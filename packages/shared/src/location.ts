export type LocationFix = {
  lat: number;
  lng: number;
  accuracyM: number | null;
  recordedAtMs: number;
};

export type LocationRead =
  | { ok: true; fix: LocationFix }
  | {
      ok: false;
      reason: 'denied' | 'unavailable' | 'timeout' | 'inaccurate' | 'stale';
      message: string;
    };

export const LOCATION_DENIED_MESSAGE =
  'Location permission is off. DROP cannot see this Keke until you allow location.';
export const LOCATION_UNAVAILABLE_MESSAGE =
  'This device cannot share a location right now. You will not be offered trips until a real GPS fix is available.';
export const LOCATION_TIMEOUT_MESSAGE =
  'Location timed out. DROP will try again. A sample pin is not used.';
export const LOCATION_INACCURATE_MESSAGE =
  'The GPS fix is too rough to use. Move to an open area and try again.';
export const LOCATION_STALE_MESSAGE =
  'The last GPS fix is too old. DROP will wait for a fresh location.';

const MAX_ACCURACY_M = 150;
const MAX_AGE_MS = 30_000;

export function readLocationFix(
  input: {
    lat: number;
    lng: number;
    accuracyM?: number | null;
    recordedAtMs?: number | null;
  } | null,
  nowMs = Date.now(),
): LocationRead {
  if (!input) {
    return { ok: false, reason: 'unavailable', message: LOCATION_UNAVAILABLE_MESSAGE };
  }
  if (!Number.isFinite(input.lat) || !Number.isFinite(input.lng)) {
    return { ok: false, reason: 'unavailable', message: LOCATION_UNAVAILABLE_MESSAGE };
  }
  if (input.lat < -90 || input.lat > 90 || input.lng < -180 || input.lng > 180) {
    return { ok: false, reason: 'unavailable', message: LOCATION_UNAVAILABLE_MESSAGE };
  }
  if (input.accuracyM != null && input.accuracyM > MAX_ACCURACY_M) {
    return { ok: false, reason: 'inaccurate', message: LOCATION_INACCURATE_MESSAGE };
  }
  const recordedAtMs = input.recordedAtMs ?? nowMs;
  if (nowMs - recordedAtMs > MAX_AGE_MS) {
    return { ok: false, reason: 'stale', message: LOCATION_STALE_MESSAGE };
  }
  return {
    ok: true,
    fix: {
      lat: input.lat,
      lng: input.lng,
      accuracyM: input.accuracyM ?? null,
      recordedAtMs,
    },
  };
}

export function locationFailure(
  reason: 'denied' | 'unavailable' | 'timeout' | 'inaccurate' | 'stale',
): LocationRead {
  const message =
    reason === 'denied'
      ? LOCATION_DENIED_MESSAGE
      : reason === 'timeout'
        ? LOCATION_TIMEOUT_MESSAGE
        : reason === 'inaccurate'
          ? LOCATION_INACCURATE_MESSAGE
          : reason === 'stale'
            ? LOCATION_STALE_MESSAGE
            : LOCATION_UNAVAILABLE_MESSAGE;
  return { ok: false, reason, message };
}
