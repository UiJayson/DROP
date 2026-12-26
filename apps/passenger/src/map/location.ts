import type { LatLng } from '@drop/shared';
import { Platform } from 'react-native';

export type LocationErrorReason =
  | 'unsupported'
  | 'insecure'
  | 'denied'
  | 'unavailable'
  | 'timeout';

export type LocationResult =
  | { ok: true; point: LatLng; accuracyM?: number }
  | { ok: false; reason: LocationErrorReason };

type NativeLocation = {
  requestForegroundPermissionsAsync: () => Promise<{ status: string }>;
  getCurrentPositionAsync: (options: { accuracy: number }) => Promise<{
    coords: { latitude: number; longitude: number; accuracy?: number | null };
  }>;
  Accuracy: { Balanced: number };
};

async function loadNativeLocation(): Promise<NativeLocation | null> {
  try {
    return (await import('expo-location')) as unknown as NativeLocation;
  } catch {
    return null;
  }
}

function requestPosition(
  geo: Geolocation,
  options: PositionOptions,
): Promise<LocationResult> {
  return new Promise((resolve) => {
    geo.getCurrentPosition(
      (position) =>
        resolve({
          ok: true,
          point: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
          accuracyM: position.coords.accuracy,
        }),
      (err) => {
        if (err.code === 1) {
          resolve({ ok: false, reason: 'denied' });
        } else if (err.code === 3) {
          resolve({ ok: false, reason: 'timeout' });
        } else {
          resolve({ ok: false, reason: 'unavailable' });
        }
      },
      options,
    );
  });
}

async function readWebFixDetailed(): Promise<LocationResult> {
  if (typeof globalThis !== 'undefined' && 'isSecureContext' in globalThis) {
    const secure = (globalThis as { isSecureContext?: boolean }).isSecureContext;
    if (secure === false) {
      return { ok: false, reason: 'insecure' };
    }
  }
  const geo = globalThis.navigator?.geolocation;
  if (!geo) {
    return { ok: false, reason: 'unsupported' };
  }

  // Check current permission state if supported so we don't confuse a denied permission with a timeout.
  try {
    const perms = (
      globalThis.navigator as {
        permissions?: { query: (desc: { name: string }) => Promise<{ state: string }> };
      }
    ).permissions;
    if (perms) {
      const status = await perms.query({ name: 'geolocation' });
      if (status.state === 'denied') {
        return { ok: false, reason: 'denied' };
      }
    }
  } catch {
    // Permissions API may not support geolocation in all browsers; continue to getCurrentPosition.
  }

  // First attempt: accurate fix with a generous timeout.
  const first = await requestPosition(geo, {
    enableHighAccuracy: true,
    maximumAge: 60_000,
    timeout: 10_000,
  });
  if (first.ok || first.reason === 'denied') {
    return first;
  }

  // Second attempt: coarse/Wi-Fi fallback for desktops or indoors where GPS high accuracy fails.
  return requestPosition(geo, {
    enableHighAccuracy: false,
    maximumAge: 180_000,
    timeout: 12_000,
  });
}

async function readNativeFixDetailed(): Promise<LocationResult> {
  const Location = await loadNativeLocation();
  if (!Location) {
    return { ok: false, reason: 'unsupported' };
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return { ok: false, reason: 'denied' };
  }
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      ok: true,
      point: {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      },
      accuracyM: position.coords.accuracy ?? undefined,
    };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Detailed foreground location check distinguishing denied vs insecure vs timeout/unavailable. */
export function readDeviceFixDetailed(): Promise<LocationResult> {
  if (Platform.OS === 'web') {
    return readWebFixDetailed();
  }
  return readNativeFixDetailed();
}

/** Foreground location only. A failed read stays null; no sample pin is invented. */
export async function readDeviceFix(): Promise<LatLng | null> {
  const res = await readDeviceFixDetailed();
  return res.ok ? res.point : null;
}
