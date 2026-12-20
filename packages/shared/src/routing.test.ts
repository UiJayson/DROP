import { describe, expect, it } from 'vitest';

import {
  parseGoogleRoute,
  parseOsrmRoute,
  parseRoadRouteResult,
  roadDistanceLooksPlausible,
  straightLineEstimateM,
  validRoutePoint,
  withinLagosBounds,
} from './routing';

const ikeja = { lat: 6.614, lng: 3.342 };
const mall = { lat: 6.616, lng: 3.351 };

describe('routing bounds', () => {
  it('accepts Lagos coordinates and rejects impossible points', () => {
    expect(validRoutePoint(ikeja)).toBe(true);
    expect(withinLagosBounds(ikeja)).toBe(true);
    expect(validRoutePoint({ lat: 120, lng: 3.3 })).toBe(false);
    expect(withinLagosBounds({ lat: 51.5, lng: -0.12 })).toBe(false);
  });

  it('keeps the same straight-line fare fallback the database uses', () => {
    const estimate = straightLineEstimateM(ikeja, mall);
    expect(estimate).toBeGreaterThan(0);
    expect(roadDistanceLooksPlausible(ikeja, mall, estimate)).toBe(true);
    expect(roadDistanceLooksPlausible(ikeja, mall, 10)).toBe(false);
  });
});

describe('routing payloads', () => {
  it('reads an OSRM road line and distance', () => {
    expect(
      parseOsrmRoute({
        routes: [
          {
            distance: 1840.2,
            geometry: {
              coordinates: [
                [3.342, 6.614],
                [3.351, 6.616],
              ],
            },
          },
        ],
      }),
    ).toEqual({
      distanceM: 1840,
      line: [
        [3.342, 6.614],
        [3.351, 6.616],
      ],
    });
    expect(parseOsrmRoute({ routes: [] })).toBeNull();
  });

  it('reads a Google Routes distance and optional geometry', () => {
    expect(parseGoogleRoute({ routes: [{ distanceMeters: 2100 }] })).toEqual({
      distanceM: 2100,
      line: [],
    });
  });

  it('reads a proxy response and rejects a broken line', () => {
    expect(
      parseRoadRouteResult({
        kind: 'straight',
        configured: false,
        distanceM: 1200,
        source: 'estimate',
        line: [
          [3.342, 6.614],
          [3.351, 6.616],
        ],
        fallbackReason: 'Routing is not configured.',
      })?.kind,
    ).toBe('straight');
    expect(parseRoadRouteResult({ kind: 'road', line: [[3.3, 6.6]] })).toBeNull();
  });
});
