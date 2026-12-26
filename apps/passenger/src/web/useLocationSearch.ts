import { canonicalPlaces, type Place } from '@drop/shared';
import { useEffect, useMemo, useRef, useState } from 'react';

import { rememberPlace, rememberedPlaces } from '../v2/place-catalog';

const PHOTON = 'https://photon.komoot.io';
/** Greater Lagos. Keeps suggestions relevant to where DROP operates. */
const LAGOS_BBOX = '2.7,6.2,4.4,6.9';
const DEBOUNCE_MS = 180;
const MIN_CHARS = 2;
const LIMIT = 8;

export type SearchScope = 'pickup' | 'destination';
export type SearchStatus = 'idle' | 'loading' | 'error';

type LatLng = { lat: number; lng: number };

type PhotonFeature = {
  geometry?: { coordinates?: number[] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    housenumber?: string;
    street?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
  };
};

function distanceM(from: LatLng, to: LatLng): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLng = rad(to.lng - from.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h))));
}

function unique(parts: (string | undefined)[], skip: string): string[] {
  const seen = new Set([skip.toLowerCase()]);
  const out: string[] = [];
  for (const part of parts) {
    const value = part?.trim();
    if (value && !seen.has(value.toLowerCase())) {
      seen.add(value.toLowerCase());
      out.push(value);
    }
  }
  return out;
}

function toPlace(feature: PhotonFeature, bias: LatLng): Place | null {
  const coords = feature.geometry?.coordinates;
  const props = feature.properties ?? {};
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const street = [props.housenumber, props.street].filter(Boolean).join(' ').trim();
  const name = props.name?.trim() || street || props.district || props.locality || props.city;
  if (!name) return null;
  const detail = unique(
    [street, props.district ?? props.locality, props.city ?? props.county, props.state],
    name,
  ).join(', ');
  const place: Place = {
    id: `osm:${props.osm_type ?? 'x'}${props.osm_id ?? `${lat.toFixed(5)},${lng.toFixed(5)}`}`,
    name,
    detail: detail || 'Lagos, Nigeria',
    distanceM: distanceM(bias, { lat, lng }),
    lat,
    lng,
    recent: false,
    // Service-area restrictions temporarily disabled during development/testing.
    restricted: false,
  };
  rememberPlace(place);
  return place;
}

async function fetchPlaces(query: string, bias: LatLng, signal: AbortSignal): Promise<Place[]> {
  const url =
    `${PHOTON}/api/?q=${encodeURIComponent(query)}&lat=${bias.lat.toFixed(4)}` +
    `&lon=${bias.lng.toFixed(4)}&limit=${LIMIT}&lang=en&bbox=${LAGOS_BBOX}`;
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Location search failed (${response.status})`);
  }
  const json = (await response.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();
  const places: Place[] = [];
  for (const feature of json.features ?? []) {
    const place = toPlace(feature, bias);
    if (!place) continue;
    const key = `${place.name}|${place.detail}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    places.push(place);
  }
  return places;
}

/** Street-level name for a dropped pin. Returns null when nothing useful is found. */
export async function reverseGeocode(point: LatLng, signal?: AbortSignal): Promise<string | null> {
  const nearby = await reverseGeocodeNearby(point, signal);
  return nearby[0]?.name ?? null;
}

/**
 * Reverse-geocodes GPS coordinates into readable nearby address suggestions so
 * the user can verify or adjust their detected Current Location.
 */
export async function reverseGeocodeNearby(
  point: LatLng,
  signal?: AbortSignal,
): Promise<Place[]> {
  try {
    const response = await fetch(
      `${PHOTON}/reverse?lat=${point.lat.toFixed(6)}&lon=${point.lng.toFixed(6)}&limit=5&lang=en`,
      { signal },
    );
    if (!response.ok) return [];
    const json = (await response.json()) as { features?: PhotonFeature[] };
    const seen = new Set<string>();
    const places: Place[] = [];
    for (const feature of json.features ?? []) {
      const place = toPlace(feature, point);
      if (!place) continue;
      const key = `${place.name}|${place.detail}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      places.push(place);
    }
    return places;
  } catch {
    return [];
  }
}

function matches(place: Place, needle: string): boolean {
  return `${place.name} ${place.detail}`.toLowerCase().includes(needle);
}

/**
 * Live place search for the pickup and destination fields.
 * Uses the Google Places suggestions DROP already loads when a Maps key exists,
 * otherwise the OpenStreetMap Photon geocoder. Nothing is hard-coded and nothing
 * is auto-selected. Previous results stay on screen while the next ones load,
 * so the list never flickers empty between keystrokes.
 */
export function useLocationSearch({
  scope,
  query,
  bias,
  enabled,
  googleActive,
  googleSuggestions,
}: {
  scope: SearchScope;
  query: string;
  bias: LatLng;
  enabled: boolean;
  googleActive: boolean;
  googleSuggestions: readonly Place[];
}): { results: Place[]; status: SearchStatus } {
  const trimmed = query.trim();
  const [remote, setRemote] = useState<{ scope: SearchScope; places: Place[] } | null>(null);
  const [status, setStatus] = useState<SearchStatus>('idle');
  const cache = useRef(new Map<string, Place[]>());
  const biasRef = useRef(bias);

  useEffect(() => {
    biasRef.current = bias;
  });

  useEffect(() => {
    if (!enabled || googleActive || trimmed.length < MIN_CHARS) {
      setRemote(null);
      setStatus('idle');
      return undefined;
    }
    const key = trimmed.toLowerCase();
    const cached = cache.current.get(key);
    if (cached) {
      setRemote({ scope, places: cached });
      setStatus('idle');
      return undefined;
    }
    const controller = new AbortController();
    setStatus('loading');
    const timer = setTimeout(() => {
      fetchPlaces(trimmed, biasRef.current, controller.signal)
        .then((places) => {
          cache.current.set(key, places);
          setRemote({ scope, places });
          setStatus('idle');
        })
        .catch((error: unknown) => {
          if ((error as { name?: string }).name !== 'AbortError') {
            setStatus('error');
          }
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, googleActive, scope, trimmed]);

  const results = useMemo(() => {
    const catalog = [...canonicalPlaces, ...rememberedPlaces()];
    if (!trimmed) {
      return scope === 'destination' ? canonicalPlaces.filter((place) => place.recent) : [];
    }
    const needle = trimmed.toLowerCase();
    const local = catalog.filter((place) => matches(place, needle));
    const lead =
      googleActive && googleSuggestions.length > 0
        ? [...googleSuggestions]
        : remote && remote.scope === scope
          ? remote.places
          : [];
    const names = new Set(lead.map((place) => place.name.toLowerCase()));
    const extras: Place[] = [];
    for (const place of local) {
      const name = place.name.toLowerCase();
      if (!names.has(name)) {
        names.add(name);
        extras.push(place);
      }
    }
    return [...lead, ...extras].slice(0, LIMIT);
  }, [googleActive, googleSuggestions, remote, scope, trimmed]);

  return { results, status };
}
