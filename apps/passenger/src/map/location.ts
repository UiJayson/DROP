import type { LatLng } from '@drop/shared';
import { Platform } from 'react-native';

type NativeLocation = {
  requestForegroundPermissionsAsync: () => Promise<{ status: string }>;
  getCurrentPositionAsync: (options: { accuracy: number }) => Promise<{
    coords: { latitude: number; longitude: number };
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

function readWebFix(): Promise<LatLng | null> {
  const geo = globalThis.navigator?.geolocation;
  if (!geo) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    geo.getCurrentPosition(
      (position) =>
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }),
      () => resolve(null),
      { enableHighAccuracy: false, maximumAge: 15_000, timeout: 8_000 },
    );
  });
}

async function readNativeFix(): Promise<LatLng | null> {
  const Location = await loadNativeLocation();
  if (!Location) {
    return null;
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return null;
  }
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      lat: position.coords.latitude,
      lng: position.coords.longitude,
    };
  } catch {
    return null;
  }
}

/** Foreground location only. A failed read stays null; no sample pin is invented. */
export function readDeviceFix(): Promise<LatLng | null> {
  if (Platform.OS === 'web') {
    return readWebFix();
  }
  return readNativeFix();
}
