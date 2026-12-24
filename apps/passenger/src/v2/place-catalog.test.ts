import { describe, expect, it } from 'vitest';

import { catalogPlaceById, isGooglePlaceId, rememberPlace } from './place-catalog';

describe('place catalog', () => {
  it('keeps canonical places and session Google places', () => {
    expect(catalogPlaceById('ikeja-mall')?.name).toBeTruthy();
    rememberPlace({
      id: 'g:abc',
      name: 'Sample mall',
      detail: 'Google Maps',
      distanceM: 400,
      lat: 6.6,
      lng: 3.35,
      recent: false,
      restricted: false,
    });
    expect(catalogPlaceById('g:abc')?.name).toBe('Sample mall');
    expect(isGooglePlaceId('g:abc')).toBe(true);
    expect(isGooglePlaceId('ikeja-mall')).toBe(false);
  });
});
