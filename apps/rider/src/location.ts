import { locationFailure, readLocationFix, type LocationRead } from '@drop/shared';
import { Platform } from 'react-native';

type NativeLocation = {
  requestForegroundPermissionsAsync: () => Promise<{ status: string }>;
  getCurrentPositionAsync: (options: { accuracy: number }) => Promise<{
    coords: { latitude: number; longitude: number; accuracy: number | null };
    timestamp: number;
  }>;
  Accuracy: { Balanced: number; High: number };
};

async function loadNativeLocation(): Promise<NativeLocation | null> {
  try {
    return (await import('expo-location')) as unknown as NativeLocation;
  } catch {
    return null;
  }
}

function readWebLocation(highAccuracy: boolean): Promise<LocationRead> {
  const geo = globalThis.navigator?.geolocation;
  if (!geo) {
    return Promise.resolve(locationFailure('unavailable'));
  }
  return new Promise((resolve) => {
    geo.getCurrentPosition(
      (position) => {
        resolve(
          readLocationFix({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracyM: position.coords.accuracy,
            recordedAtMs: position.timestamp,
          }),
        );
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          resolve(locationFailure('denied'));
          return;
        }
        if (error.code === error.TIMEOUT) {
          resolve(locationFailure('timeout'));
          return;
        }
        resolve(locationFailure('unavailable'));
      },
      { enableHighAccuracy: highAccuracy, maximumAge: 10_000, timeout: 8_000 },
    );
  });
}

async function readNativeLocation(highAccuracy: boolean): Promise<LocationRead> {
  const Location = await loadNativeLocation();
  if (!Location) {
    return locationFailure('unavailable');
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return locationFailure('denied');
  }
  try {
    const position = await Location.getCurrentPositionAsync({
      accuracy: highAccuracy ? Location.Accuracy.High : Location.Accuracy.Balanced,
    });
    return readLocationFix({
      lat: position.coords.latitude,
      lng: position.coords.longitude,
      accuracyM: position.coords.accuracy,
      recordedAtMs: position.timestamp,
    });
  } catch {
    return locationFailure('unavailable');
  }
}

/** Foreground location only. Never substitutes a sample coordinate. */
export async function readRiderLocation(highAccuracy = false): Promise<LocationRead> {
  if (Platform.OS === 'web') {
    return readWebLocation(highAccuracy);
  }
  return readNativeLocation(highAccuracy);
}
