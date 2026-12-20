export type RoutePoint = {
  lat: number;
  lng: number;
};

export type RoadRouteResult = {
  kind: 'road' | 'straight';
  configured: boolean;
  distanceM: number | null;
  source: 'google' | 'osrm' | 'provider' | 'estimate' | null;
  line: [number, number][];
  fallbackReason: string | null;
};

const LAGOS_BOUNDS = {
  minLat: 6.3,
  maxLat: 6.8,
  minLng: 3.0,
  maxLng: 3.7,
};

export function isFiniteCoordinate(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function validRoutePoint(point: RoutePoint | null | undefined): point is RoutePoint {
  if (!point) {
    return false;
  }
  return (
    isFiniteCoordinate(point.lat) &&
    isFiniteCoordinate(point.lng) &&
    point.lat >= -90 &&
    point.lat <= 90 &&
    point.lng >= -180 &&
    point.lng <= 180
  );
}

export function withinLagosBounds(point: RoutePoint): boolean {
  return (
    point.lat >= LAGOS_BOUNDS.minLat &&
    point.lat <= LAGOS_BOUNDS.maxLat &&
    point.lng >= LAGOS_BOUNDS.minLng &&
    point.lng <= LAGOS_BOUNDS.maxLng
  );
}

export function haversineDistanceM(from: RoutePoint, to: RoutePoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function straightLineEstimateM(from: RoutePoint, to: RoutePoint): number {
  return Math.max(0, Math.round(haversineDistanceM(from, to) * 1.4));
}

export function roadDistanceLooksPlausible(
  from: RoutePoint,
  to: RoutePoint,
  distanceM: number,
): boolean {
  if (!Number.isFinite(distanceM) || distanceM < 0) {
    return false;
  }
  const straight = haversineDistanceM(from, to);
  if (straight <= 1) {
    return distanceM <= 500;
  }
  const min = Math.round(straight * 0.85);
  const max = Math.max(500, Math.round(straight * 3));
  return distanceM >= min && distanceM <= max;
}

export function parseOsrmRoute(
  body: unknown,
): { distanceM: number; line: [number, number][] } | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const routes = (body as { routes?: unknown }).routes;
  if (!Array.isArray(routes) || routes.length === 0) {
    return null;
  }
  const route = routes[0] as { distance?: unknown; geometry?: { coordinates?: unknown } };
  const distance = route.distance;
  const coordinates = route.geometry?.coordinates;
  if (typeof distance !== 'number' || !Number.isFinite(distance) || distance < 0) {
    return null;
  }
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }
  const line: [number, number][] = [];
  for (const pair of coordinates) {
    if (!Array.isArray(pair) || pair.length < 2) {
      return null;
    }
    const lng = pair[0];
    const lat = pair[1];
    if (typeof lng !== 'number' || typeof lat !== 'number') {
      return null;
    }
    line.push([lng, lat]);
  }
  return { distanceM: Math.round(distance), line };
}

export function parseGoogleRoute(
  body: unknown,
): { distanceM: number; line: [number, number][] } | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const routes = (body as { routes?: unknown }).routes;
  if (!Array.isArray(routes) || routes.length === 0) {
    return null;
  }
  const route = routes[0] as {
    distanceMeters?: unknown;
    polyline?: { geoJsonLinestring?: { coordinates?: unknown } };
  };
  const metres = route.distanceMeters;
  if (typeof metres !== 'number' || !Number.isFinite(metres) || metres < 0) {
    return null;
  }
  const coordinates = route.polyline?.geoJsonLinestring?.coordinates;
  const line: [number, number][] = [];
  if (Array.isArray(coordinates)) {
    for (const pair of coordinates) {
      if (!Array.isArray(pair) || pair.length < 2) {
        return null;
      }
      const lng = pair[0];
      const lat = pair[1];
      if (typeof lng !== 'number' || typeof lat !== 'number') {
        return null;
      }
      line.push([lng, lat]);
    }
  }
  return { distanceM: Math.round(metres), line };
}

export function parseRoadRouteResult(body: unknown): RoadRouteResult | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const payload = body as Partial<RoadRouteResult> & { line?: unknown };
  if (payload.kind !== 'road' && payload.kind !== 'straight') {
    return null;
  }
  if (!Array.isArray(payload.line) || payload.line.length < 2) {
    return null;
  }
  const line: [number, number][] = [];
  for (const pair of payload.line) {
    if (!Array.isArray(pair) || pair.length < 2) {
      return null;
    }
    const lng = pair[0];
    const lat = pair[1];
    if (typeof lng !== 'number' || typeof lat !== 'number') {
      return null;
    }
    line.push([lng, lat]);
  }
  return {
    kind: payload.kind,
    configured: payload.configured === true,
    distanceM:
      typeof payload.distanceM === 'number' && Number.isFinite(payload.distanceM)
        ? payload.distanceM
        : null,
    source:
      payload.source === 'google' ||
      payload.source === 'osrm' ||
      payload.source === 'provider' ||
      payload.source === 'estimate'
        ? payload.source
        : null,
    line,
    fallbackReason: typeof payload.fallbackReason === 'string' ? payload.fallbackReason : null,
  };
}
