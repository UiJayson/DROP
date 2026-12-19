import { describe, expect, it } from 'vitest';

import { requestRoadRoute } from './routing';
import type { DropSupabase } from './supabase';

describe('requestRoadRoute', () => {
  it('returns an honest straight-line fallback when the proxy fails', async () => {
    const client = {
      functions: {
        invoke: async () => ({ data: null, error: { message: 'offline' } }),
      },
    } as unknown as DropSupabase;
    const result = await requestRoadRoute(
      client,
      { lat: 6.614, lng: 3.342 },
      { lat: 6.616, lng: 3.351 },
    );
    expect(result.kind).toBe('straight');
    expect(result.configured).toBe(false);
    expect(result.fallbackReason).toBe('offline');
  });

  it('accepts a validated proxy road route', async () => {
    const client = {
      functions: {
        invoke: async () => ({
          data: {
            kind: 'road',
            configured: true,
            distanceM: 1800,
            source: 'osrm',
            line: [
              [3.342, 6.614],
              [3.348, 6.615],
              [3.351, 6.616],
            ],
            fallbackReason: null,
          },
          error: null,
        }),
      },
    } as unknown as DropSupabase;
    const result = await requestRoadRoute(
      client,
      { lat: 6.614, lng: 3.342 },
      { lat: 6.616, lng: 3.351 },
    );
    expect(result.kind).toBe('road');
    expect(result.distanceM).toBe(1800);
    expect(result.line).toHaveLength(3);
  });
});
