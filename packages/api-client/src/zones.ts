import { configuredZones, type ServiceZoneConfig, type ZoneBounds } from '@drop/shared';

import type { DropSupabase } from './supabase';

type ZoneRow = {
  id: string;
  name: string;
  type: 'service' | 'restricted';
  active: boolean;
  area: unknown;
};

function boundsFromGeoJson(area: unknown): ZoneBounds | null {
  if (!area || typeof area !== 'object') {
    return null;
  }
  const record = area as { type?: string; coordinates?: unknown };
  const polygons =
    record.type === 'MultiPolygon'
      ? record.coordinates
      : record.type === 'Polygon'
        ? [record.coordinates]
        : null;
  if (!Array.isArray(polygons)) {
    return null;
  }
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const polygon of polygons) {
    if (!Array.isArray(polygon)) {
      continue;
    }
    for (const ring of polygon) {
      if (!Array.isArray(ring)) {
        continue;
      }
      for (const pair of ring) {
        if (!Array.isArray(pair) || pair.length < 2) {
          continue;
        }
        const lng = Number(pair[0]);
        const lat = Number(pair[1]);
        if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
          continue;
        }
        minLng = Math.min(minLng, lng);
        minLat = Math.min(minLat, lat);
        maxLng = Math.max(maxLng, lng);
        maxLat = Math.max(maxLat, lat);
      }
    }
  }
  if (!Number.isFinite(minLng) || !Number.isFinite(minLat)) {
    return null;
  }
  return { minLng, minLat, maxLng, maxLat };
}

function fallbackBounds(id: string): ZoneBounds | null {
  return configuredZones.find((zone) => zone.id === id)?.bounds ?? null;
}

export async function listServiceZones(client: DropSupabase): Promise<ServiceZoneConfig[]> {
  const { data, error } = await client.from('service_zones').select('id, name, type, active, area');
  if (error) {
    throw new Error(error.message);
  }
  const rows = (data ?? []) as ZoneRow[];
  return rows.flatMap((row) => {
    const bounds = boundsFromGeoJson(row.area) ?? fallbackBounds(row.id);
    if (!bounds) {
      return [];
    }
    const known = configuredZones.find((zone) => zone.id === row.id);
    return [
      {
        id: row.id,
        name: row.name,
        type: row.type,
        active: row.active,
        primary: known?.primary ?? false,
        bounds,
      } satisfies ServiceZoneConfig,
    ];
  });
}

export type OpenPassengerRequest = {
  requestId: string;
  offerKobo: number;
  radiusM: number;
  expiresAt: string;
  dropoffLabel: string;
  pickupNote: string | null;
  pickup: { lat: number; lng: number };
  dropoff: { lat: number; lng: number };
};

function pointFromGeo(value: unknown): { lat: number; lng: number } | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as { type?: string; coordinates?: unknown };
  if (record.type !== 'Point' || !Array.isArray(record.coordinates)) {
    return null;
  }
  const lng = Number(record.coordinates[0]);
  const lat = Number(record.coordinates[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { lat, lng };
}

export async function loadOpenPassengerRequest(
  client: DropSupabase,
  passengerId: string,
): Promise<OpenPassengerRequest | null> {
  const { data, error } = await client
    .from('ride_requests')
    .select(
      'id, offer_kobo, radius_m, expires_at, dropoff_label, pickup_note, pickup, dropoff, status',
    )
    .eq('passenger_id', passengerId)
    .eq('status', 'searching')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    return null;
  }
  const pickup = pointFromGeo(data.pickup);
  const dropoff = pointFromGeo(data.dropoff);
  if (!pickup || !dropoff) {
    return null;
  }
  return {
    requestId: String(data.id),
    offerKobo: Number(data.offer_kobo),
    radiusM: Number(data.radius_m),
    expiresAt: String(data.expires_at),
    dropoffLabel: String(data.dropoff_label),
    pickupNote: data.pickup_note == null ? null : String(data.pickup_note),
    pickup,
    dropoff,
  };
}
