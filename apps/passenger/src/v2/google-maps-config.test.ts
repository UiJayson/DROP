import { describe, expect, it } from 'vitest';

import {
  googleMapsMapIdOrDemo,
  readGoogleMapsBrowserKey,
  readGoogleMapsMapId,
} from './google-maps-config';

describe('Google Maps browser config', () => {
  it('treats a blank key as the keyless fallback', () => {
    expect(readGoogleMapsBrowserKey({ EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: '  ' })).toBeNull();
    expect(readGoogleMapsBrowserKey({ EXPO_PUBLIC_GOOGLE_MAPS_API_KEY: 'maps-key' })).toBe(
      'maps-key',
    );
  });

  it('reads an optional map ID and falls back to the demo ID', () => {
    expect(readGoogleMapsMapId({ EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID: '' })).toBeNull();
    expect(readGoogleMapsMapId({ EXPO_PUBLIC_GOOGLE_MAPS_MAP_ID: ' abc ' })).toBe('abc');
    expect(googleMapsMapIdOrDemo(null)).toBe('DEMO_MAP_ID');
    expect(googleMapsMapIdOrDemo('styled')).toBe('styled');
  });
});
