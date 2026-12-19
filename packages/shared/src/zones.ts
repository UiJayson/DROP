import type { LatLng } from './matching';
import { ikejaTestPickup, sampleDestinationById, sampleDestinations } from './matching';
import type { Place } from './prototype';

/**
 * Launch geography for DROP.
 *
 * Ikeja stays the primary active seeded zone until the owner locks Festac,
 * Ikeja, or both. Festac is recorded as a configurable inactive zone so it
 * can be enabled later without rewriting matching. Rectangles are development
 * bounds, not legal service boundaries.
 */

export type ZoneBounds = {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
};

export type ServiceZoneConfig = {
  id: string;
  name: string;
  type: 'service' | 'restricted';
  active: boolean;
  primary: boolean;
  bounds: ZoneBounds;
};

export const IKEJA_ZONE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
export const IKEJA_RESTRICTED_ZONE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';
export const FESTAC_ZONE_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3';

export const ikejaServiceZone: ServiceZoneConfig = {
  id: IKEJA_ZONE_ID,
  name: 'Lagos — Ikeja test zone',
  type: 'service',
  active: true,
  primary: true,
  bounds: { minLng: 3.32, minLat: 6.58, maxLng: 3.38, maxLat: 6.63 },
};

export const ikejaRestrictedZone: ServiceZoneConfig = {
  id: IKEJA_RESTRICTED_ZONE_ID,
  name: 'Sample restricted block (not a legal boundary)',
  type: 'restricted',
  active: true,
  primary: false,
  bounds: { minLng: 3.36, minLat: 6.59, maxLng: 3.37, maxLat: 6.6 },
};

/** Configurable Festac rectangle. Inactive until the owner enables it. */
export const festacServiceZone: ServiceZoneConfig = {
  id: FESTAC_ZONE_ID,
  name: 'Lagos — Festac configurable zone',
  type: 'service',
  active: false,
  primary: false,
  bounds: { minLng: 3.18, minLat: 6.44, maxLng: 3.32, maxLat: 6.48 },
};

export const configuredZones: readonly ServiceZoneConfig[] = [
  ikejaServiceZone,
  ikejaRestrictedZone,
  festacServiceZone,
];

export const canonicalPickup = {
  title: ikejaTestPickup.label,
  note: 'Allen Avenue, by the Ikeja bus stop',
  area: 'Ikeja',
  lat: ikejaTestPickup.lat,
  lng: ikejaTestPickup.lng,
  label: ikejaTestPickup.label,
} as const;

export const OUT_OF_SERVICE_MESSAGE =
  'That point is outside the current DROP service area. Pick a place inside the live zone.';

export const RESTRICTED_ZONE_MESSAGE =
  'Keke does not run to that point. Pick another place in the service area.';

export const FESTAC_INACTIVE_MESSAGE =
  'Festac is saved as a configurable zone and is not live yet. DROP currently serves the Ikeja test area.';

function covers(bounds: ZoneBounds, point: LatLng): boolean {
  return (
    point.lng >= bounds.minLng &&
    point.lng <= bounds.maxLng &&
    point.lat >= bounds.minLat &&
    point.lat <= bounds.maxLat
  );
}

export function zoneById(
  id: string,
  zones: readonly ServiceZoneConfig[] = configuredZones,
): ServiceZoneConfig | undefined {
  return zones.find((zone) => zone.id === id);
}

export function activeServiceZones(
  zones: readonly ServiceZoneConfig[] = configuredZones,
): readonly ServiceZoneConfig[] {
  return zones.filter((zone) => zone.active && zone.type === 'service');
}

export function primaryActiveZone(
  zones: readonly ServiceZoneConfig[] = configuredZones,
): ServiceZoneConfig {
  return (
    activeServiceZones(zones).find((zone) => zone.primary) ??
    activeServiceZones(zones)[0] ??
    ikejaServiceZone
  );
}

export function pointInZone(point: LatLng, zone: ServiceZoneConfig): boolean {
  return covers(zone.bounds, point);
}

export function restrictedZoneFor(
  point: LatLng,
  zones: readonly ServiceZoneConfig[] = configuredZones,
): ServiceZoneConfig | undefined {
  return zones.find(
    (zone) => zone.active && zone.type === 'restricted' && covers(zone.bounds, point),
  );
}

export function serviceZoneFor(
  point: LatLng,
  zones: readonly ServiceZoneConfig[] = configuredZones,
): ServiceZoneConfig | undefined {
  return activeServiceZones(zones).find((zone) => covers(zone.bounds, point));
}

export function zoneProblem(
  point: LatLng,
  label: 'pickup' | 'drop-off',
  zones: readonly ServiceZoneConfig[] = configuredZones,
): string | null {
  if (!serviceZoneFor(point, zones)) {
    if (pointInZone(point, festacServiceZone) && !festacServiceZone.active) {
      const festac = zones.find((zone) => zone.id === FESTAC_ZONE_ID);
      if (!festac?.active) {
        return FESTAC_INACTIVE_MESSAGE;
      }
    }
    return `The ${label} is outside the DROP service area.`;
  }
  if (restrictedZoneFor(point, zones)) {
    return `The ${label} is in a restricted area. Pick another place.`;
  }
  return null;
}

export function tripZoneProblem(
  pickup: LatLng,
  dropoff: LatLng,
  zones: readonly ServiceZoneConfig[] = configuredZones,
): string | null {
  return zoneProblem(pickup, 'pickup', zones) ?? zoneProblem(dropoff, 'drop-off', zones);
}

function distanceM(from: LatLng, to: LatLng): number {
  const earth = 6_371_000;
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLng = rad(to.lng - from.lng);
  const lat1 = rad(from.lat);
  const lat2 = rad(to.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * earth * Math.asin(Math.min(1, Math.sqrt(h))));
}

export const canonicalPlaces: readonly Place[] = sampleDestinations.map((place) => {
  const restricted = Boolean(
    restrictedZoneFor(place) || zoneProblem(place, 'drop-off')?.includes('restricted'),
  );
  const outside = !serviceZoneFor(place);
  return {
    id: place.id,
    name: place.name,
    detail: place.detail,
    distanceM: distanceM(canonicalPickup, place),
    lat: place.lat,
    lng: place.lng,
    recent: place.recent,
    restricted: restricted || outside,
  };
});

export function canonicalPlaceById(id: string): Place | undefined {
  return canonicalPlaces.find((place) => place.id === id);
}

export function filterCanonicalPlaces(query: string): readonly Place[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return canonicalPlaces.filter((place) => place.recent);
  }
  return canonicalPlaces.filter((place) =>
    `${place.name} ${place.detail}`.toLowerCase().includes(needle),
  );
}

export function sampleDropoffById(id: string): LatLng | undefined {
  const sample = sampleDestinationById(id);
  return sample ? { lat: sample.lat, lng: sample.lng } : undefined;
}

export function activeZoneSummary(zones: readonly ServiceZoneConfig[] = configuredZones): string {
  const names = activeServiceZones(zones).map((zone) => zone.name);
  if (names.length === 0) {
    return 'No DROP service zone is active.';
  }
  return names.join(' · ');
}
