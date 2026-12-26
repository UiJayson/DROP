import { canonicalPlaces, serviceZoneFor, type Place } from '@drop/shared';
import { useEffect, useMemo, useState } from 'react';

import { rememberPlace, rememberedPlaces } from '../v2/place-catalog';

const DEBOUNCE_MS = 260;

function distanceM(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLng = rad(to.lng - from.lng);
  const lat1 = rad(from.lat);
  const lat2 = rad(to.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h))));
}

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    state?: string;
    countrycode?: string;
  };
};

function photonToPlace(
  feature: PhotonFeature,
  bias: { lat: number; lng: number },
  index: number,
): Place | null {
  const coords = feature.geometry?.coordinates;
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  const p = feature.properties ?? {};
  const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ').trim();
  const name = p.name || streetLine || p.district || p.city;
  if (!name) return null;
  const detailParts = [
    streetLine && streetLine !== name ? streetLine : '',
    p.district && p.district !== name ? p.district : '',
    p.city && p.city !== name ? p.city : '',
    p.state && p.state !== p.city ? p.state : '',
  ].filter(Boolean);
  const id = `osm:${p.osm_id ?? index}:${lat.toFixed(4)}:${lng.toFixed(4)}`;
  const place: Place = {
    id,
    name,
    detail: detailParts.join(', ') || 'Lagos, Nigeria',
    distanceM: distanceM(bias, { lat, lng }),
    lat,
    lng,
    recent: false,
    restricted: !serviceZoneFor({ lat, lng }) && (lat < 6.2 || lat > 6.8 || lng < 2.9 || lng > 3.7),
  };
  rememberPlace(place);
  return place;
}

/**
 * Live place autocomplete combining the local Lagos catalog with OpenStreetMap
 * Photon geocoding (free, no extra API key needed) when Google Places is not active.
 */
export function usePlaceAutocomplete(
  query: string,
  bias: { lat: number; lng: number },
  enabled: boolean,
  googleSuggestions: readonly Place[] = [],
) {
  const [remote, setRemote] = useState<Place[]>([]);
  const trimmed = query.trim();

  useEffect(() => {
    if (!enabled || trimmed.length < 2 || googleSuggestions.length > 0) {
      setRemote([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const url =
            `https://photon.komoot.io/api/?q=${encodeURIComponent(`${trimmed} Lagos`)}` +
            `&lat=${bias.lat.toFixed(4)}&lon=${bias.lng.toFixed(4)}&limit=6&lang=en`;
          const res = await fetch(url, { signal: controller.signal });
          if (!res.ok) return;
          const json = (await res.json()) as { features?: PhotonFeature[] };
          const seen = new Set<string>();
          const mapped: Place[] = [];
          for (const [idx, feat] of (json.features ?? []).entries()) {
            const place = photonToPlace(feat, bias, idx);
            if (!place) continue;
            const key = `${place.name.toLowerCase()}|${place.detail.toLowerCase()}`;
            if (seen.has(key)) continue;
            seen.add(key);
            mapped.push(place);
          }
          setRemote(mapped);
        } catch {
          // Offline or aborted: keep local catalog matches.
        }
      })();
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [bias.lat, bias.lng, enabled, googleSuggestions.length, trimmed]);

  const localMatches = useMemo(() => {
    const all = [...canonicalPlaces, ...rememberedPlaces()];
    const deduped: Place[] = [];
    const ids = new Set<string>();
    for (const item of all) {
      if (ids.has(item.id)) continue;
      ids.add(item.id);
      deduped.push(item);
    }
    if (!trimmed) {
      return deduped.filter((item) => item.recent);
    }
    const needle = trimmed.toLowerCase();
    return deduped.filter((item) => `${item.name} ${item.detail}`.toLowerCase().includes(needle));
  }, [trimmed]);

  return useMemo(() => {
    if (!trimmed) return localMatches;
    const base = googleSuggestions.length > 0 ? [...googleSuggestions] : [...localMatches];
    const seen = new Set(base.map((p) => p.name.toLowerCase()));
    for (const item of remote) {
      if (!seen.has(item.name.toLowerCase())) {
        seen.add(item.name.toLowerCase());
        base.push(item);
      }
    }
    return base.slice(0, 8);
  }, [googleSuggestions, localMatches, remote, trimmed]);
}
