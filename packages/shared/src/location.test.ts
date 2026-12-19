import { describe, expect, it } from 'vitest';

import { LOCATION_DENIED_MESSAGE, locationFailure, readLocationFix } from './location';

describe('device location', () => {
  it('accepts a fresh accurate fix', () => {
    const result = readLocationFix(
      { lat: 6.601, lng: 3.351, accuracyM: 12, recordedAtMs: 1_000 },
      2_000,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.fix.lat).toBe(6.601);
    }
  });

  it('rejects missing, rough, and stale fixes without inventing coordinates', () => {
    expect(readLocationFix(null).ok).toBe(false);
    expect(readLocationFix({ lat: 6.6, lng: 3.3, accuracyM: 400 }).ok).toBe(false);
    expect(readLocationFix({ lat: 6.6, lng: 3.3, accuracyM: 10, recordedAtMs: 1 }, 40_000).ok).toBe(
      false,
    );
    expect(locationFailure('denied')).toEqual({
      ok: false,
      reason: 'denied',
      message: LOCATION_DENIED_MESSAGE,
    });
  });
});
