import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { v2MapStyle } from './map-style';
import { drivingRoute, parseOsrm, snapRouteEnds, straightLine } from './route';
import { v2Color, v2Font } from './tokens';

const routeSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'route.ts'), 'utf8');

describe('v2 map and route', () => {
  it('keeps the light style on OpenFreeMap and off the live yellow', () => {
    const style = v2MapStyle();
    expect(style.sources.openmaptiles?.url).toBe('https://tiles.openfreemap.org/planet');
    const land = style.layers.find((layer) => layer.id === 'land');
    expect(land?.paint?.['background-color']).toBe('#F4EFE0');
    expect(style.layers.some((layer) => layer.id === 'poi-label')).toBe(true);
    expect(style.layers.some((layer) => layer.id === 'primary')).toBe(true);
    expect(style.layers.some((layer) => layer.id === 'label-minor')).toBe(true);
    expect(style.layers.some((layer) => layer.id === 'building')).toBe(true);
    // Festac density pass: minor street names and POI labels arrive earlier.
    expect(style.layers.find((layer) => layer.id === 'label-minor')?.minzoom).toBe(14.5);
    expect(style.layers.find((layer) => layer.id === 'poi-label')?.minzoom).toBe(14);
    expect(v2Font.family).toBe('Bricolage Grotesque');
    expect(v2Color.ink).toBe('#212529');
    expect(v2Color.canvas).toBe('#F8F9FA');
    expect(v2Color.accent).toBe('#5C6770');
    expect(v2Color.accent).not.toBe('#FFE14A');
    expect(v2Color.accent).not.toBe('#DE7E2B');
  });

  it('does not call the public OSRM demo server from the passenger client', () => {
    expect(routeSource).not.toContain('router.project-osrm.org');
    expect(routeSource).not.toContain('project-osrm.org');
  });

  it('parses an OSRM line and falls back honestly when routing is unavailable', async () => {
    const line = parseOsrm({
      routes: [
        {
          geometry: {
            coordinates: [
              [3.28, 6.46],
              [3.29, 6.47],
              [3.3, 6.47],
            ],
          },
        },
      ],
    });
    expect(line).toHaveLength(3);
    expect(parseOsrm({ routes: [] })).toBeNull();
    const failed = await drivingRoute({ lng: 3.28, lat: 6.46 }, { lng: 3.19, lat: 6.46 });
    expect(failed.kind).toBe('straight');
    expect(failed.fallbackReason).toMatch(/straight-line fallback/);
    expect(failed.line).toEqual(straightLine({ lng: 3.28, lat: 6.46 }, { lng: 3.19, lat: 6.46 }));
    const snapped = snapRouteEnds(
      [
        [3.281, 6.461],
        [3.29, 6.465],
        [3.299, 6.469],
      ],
      { lng: 3.28, lat: 6.46 },
      { lng: 3.3, lat: 6.47 },
    );
    expect(snapped[0]).toEqual([3.28, 6.46]);
    expect(snapped[snapped.length - 1]).toEqual([3.3, 6.47]);
    expect(snapped[0]).not.toEqual([3.281, 6.461]);
    // The snapped road vertex next to the pickup is kept, so the stroke
    // leaves the marker along the road instead of cutting across to a
    // farther vertex.
    expect(snapped[1]).toEqual([3.281, 6.461]);
    expect(snapped.some((point) => point[0] === 3.29 && point[1] === 6.465)).toBe(true);
  });

  it('uses a proxy road line when the requester returns one', async () => {
    const road = await drivingRoute(
      { lng: 3.28, lat: 6.46 },
      { lng: 3.3, lat: 6.47 },
      async () => ({
        kind: 'road',
        fallbackReason: null,
        line: [
          [3.281, 6.461],
          [3.29, 6.465],
          [3.299, 6.469],
        ],
      }),
    );
    expect(road.kind).toBe('road');
    expect(road.line[0]).toEqual([3.28, 6.46]);
  });
});
