import { readGoogleMapsKey } from '@drop/api-client';

/** Browser key for Maps JavaScript API. Blank keeps the MapLibre fallback. */
export function readGoogleMapsBrowserKey(
  env: {
    EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?: string;
  } = {
    EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
  },
): string | null {
  return readGoogleMapsKey(env);
}

/** Optional Map ID for vector maps, Advanced Markers, and cloud styling. */
export function readGoogleMapsMapId(
  env: {
    EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID?: string;
  } = {
    EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID: process.env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID,
  },
): string | null {
  const id = (env.EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID ?? '').trim();
  return id === '' ? null : id;
}

/**
 * Advanced Markers need a map ID. Google publishes DEMO_MAP_ID for development
 * when the owner has not created a styled map ID yet.
 */
export function googleMapsMapIdOrDemo(mapId: string | null = readGoogleMapsMapId()): string {
  return mapId ?? 'DEMO_MAP_ID';
}
