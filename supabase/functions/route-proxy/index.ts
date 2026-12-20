import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.118.0';

import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import {
  parseGoogleRoute,
  parseOsrmRoute,
  readRoutingProviderConfig,
  roadDistanceLooksPlausible,
  straightLineEstimateM,
  validRoutePoint,
  withinLagosBounds,
  type RoutePoint,
} from '../_shared/routing.ts';

const TIMEOUT_MS = 6000;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 30;
const hits = new Map<string, number[]>();

function envMap(): Record<string, string | undefined> {
  return {
    ROUTING_PROVIDER: Deno.env.get('ROUTING_PROVIDER'),
    OSRM_BASE_URL: Deno.env.get('OSRM_BASE_URL'),
    OSRM_API_KEY: Deno.env.get('OSRM_API_KEY'),
    GOOGLE_ROUTES_API_KEY: Deno.env.get('GOOGLE_ROUTES_API_KEY'),
    GOOGLE_MAPS_API_KEY: Deno.env.get('GOOGLE_MAPS_API_KEY'),
    SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
    SUPABASE_ANON_KEY: Deno.env.get('SUPABASE_ANON_KEY'),
    SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  };
}

function rateLimited(actor: string): boolean {
  const now = Date.now();
  const recent = (hits.get(actor) ?? []).filter((at) => now - at < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(actor, recent);
    return true;
  }
  recent.push(now);
  hits.set(actor, recent);
  return false;
}

function straightFallback(
  from: RoutePoint,
  to: RoutePoint,
  reason: string,
  configured: boolean,
): Response {
  return jsonResponse({
    kind: 'straight',
    configured,
    distanceM: straightLineEstimateM(from, to),
    source: 'estimate',
    line: [
      [from.lng, from.lat],
      [to.lng, to.lat],
    ],
    fallbackReason: reason,
  });
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Use POST.' }, 405);
  }

  const env = envMap();
  const supabaseUrl = env.SUPABASE_URL ?? '';
  const anonKey = env.SUPABASE_ANON_KEY ?? '';
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  if (!supabaseUrl || !anonKey || !serviceKey) {
    return jsonResponse({ error: 'Routing is not configured on the server.' }, 503);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser();
  if (userError || !user) {
    return jsonResponse({ error: 'Sign in first.' }, 401);
  }
  if (rateLimited(user.id)) {
    return jsonResponse({ error: 'Too many route requests. Wait a moment.' }, 429);
  }

  let from: RoutePoint | null = null;
  let to: RoutePoint | null = null;
  try {
    const body = (await req.json()) as { origin?: RoutePoint; destination?: RoutePoint };
    from = body.origin ?? null;
    to = body.destination ?? null;
  } catch {
    return jsonResponse({ error: 'Send an origin and a destination.' }, 400);
  }
  if (!validRoutePoint(from) || !validRoutePoint(to)) {
    return jsonResponse({ error: 'Send a valid origin and destination.' }, 400);
  }
  if (!withinLagosBounds(from) || !withinLagosBounds(to)) {
    return jsonResponse({ error: 'Those places are outside the DROP routing area.' }, 400);
  }

  const config = readRoutingProviderConfig(env);
  if (!config.ok) {
    return straightFallback(from, to, config.reason, false);
  }

  try {
    let parsed: { distanceM: number; line: [number, number][] } | null = null;
    let source: 'google' | 'osrm' = 'osrm';
    if (config.provider === 'osrm') {
      const headers: Record<string, string> = {};
      if (config.apiKey) {
        headers.Authorization = `Bearer ${config.apiKey}`;
      }
      const url = `${config.baseUrl}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
      const response = await fetchWithTimeout(url, { headers });
      if (!response.ok) {
        return straightFallback(
          from,
          to,
          'The routing provider did not return a road route.',
          true,
        );
      }
      parsed = parseOsrmRoute(await response.json());
      source = 'osrm';
    } else {
      const response = await fetchWithTimeout(
        'https://routes.googleapis.com/directions/v2:computeRoutes',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': config.apiKey,
            'X-Goog-FieldMask': 'routes.distanceMeters,routes.polyline.geoJsonLinestring',
          },
          body: JSON.stringify({
            origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
            destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
            travelMode: 'TWO_WHEELER',
            polylineEncoding: 'GEO_JSON_LINESTRING',
          }),
        },
      );
      if (!response.ok) {
        return straightFallback(
          from,
          to,
          'The routing provider did not return a road route.',
          true,
        );
      }
      parsed = parseGoogleRoute(await response.json());
      source = 'google';
    }

    if (!parsed || !roadDistanceLooksPlausible(from, to, parsed.distanceM)) {
      return straightFallback(from, to, 'The routing provider returned an unusable route.', true);
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { error: cacheError } = await admin.rpc('cache_trusted_road_distance', {
      p_pickup_lat: from.lat,
      p_pickup_lng: from.lng,
      p_dropoff_lat: to.lat,
      p_dropoff_lng: to.lng,
      p_distance_m: parsed.distanceM,
      p_source: source,
    });
    if (cacheError) {
      return straightFallback(
        from,
        to,
        'The road distance could not be stored. The fare uses the straight-line estimate.',
        true,
      );
    }

    const line =
      parsed.line.length >= 2
        ? parsed.line
        : [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ];
    return jsonResponse({
      kind: parsed.line.length >= 2 ? 'road' : 'straight',
      configured: true,
      distanceM: parsed.distanceM,
      source,
      line,
      fallbackReason:
        parsed.line.length >= 2 ? null : 'The provider returned a distance without road geometry.',
    });
  } catch {
    return straightFallback(from, to, 'Road routing timed out or failed.', true);
  }
});
