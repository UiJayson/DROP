import type { RoadRouteResult } from '@drop/shared';

export type LngLat = { lng: number; lat: number };

export type DrivingRoute = {
  line: [number, number][];
  kind: 'road' | 'straight';
  fallbackReason: string | null;
};

export type RoadRouteRequester = (
  from: LngLat,
  to: LngLat,
) => Promise<Pick<RoadRouteResult, 'kind' | 'line' | 'fallbackReason'> | null>;

export function straightLine(from: LngLat, to: LngLat): [number, number][] {
  return [
    [from.lng, from.lat],
    [to.lng, to.lat],
  ];
}

function samePoint(point: [number, number], at: LngLat): boolean {
  return point[0] === at.lng && point[1] === at.lat;
}

/**
 * Pin the polyline ends to the exact markers so the stroke starts on the
 * origin glyph. Provider-snapped road vertices are kept (dropping the ones
 * near the markers made the first segment cut across from the pin to a
 * farther vertex, so the line left the marker a few pixels off the road).
 * Only exact duplicates of the ends are skipped.
 */
export function snapRouteEnds(
  line: [number, number][],
  from: LngLat,
  to: LngLat,
): [number, number][] {
  if (line.length < 2) {
    return straightLine(from, to);
  }
  const snapped: [number, number][] = [[from.lng, from.lat]];
  for (const point of line) {
    if (samePoint(point, from) || samePoint(point, to)) {
      continue;
    }
    snapped.push(point);
  }
  snapped.push([to.lng, to.lat]);
  return snapped;
}

export function parseOsrm(body: unknown): [number, number][] | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const routes = (body as { routes?: unknown }).routes;
  if (!Array.isArray(routes) || routes.length === 0) {
    return null;
  }
  const geometry = (routes[0] as { geometry?: { coordinates?: unknown } }).geometry;
  const coordinates = geometry?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }
  const line: [number, number][] = [];
  for (const pair of coordinates) {
    if (!Array.isArray(pair) || pair.length < 2) {
      return null;
    }
    const lng = pair[0];
    const lat = pair[1];
    if (typeof lng !== 'number' || typeof lat !== 'number') {
      return null;
    }
    line.push([lng, lat]);
  }
  return line;
}

function honestStraight(from: LngLat, to: LngLat, reason: string): DrivingRoute {
  return { line: straightLine(from, to), kind: 'straight', fallbackReason: reason };
}

export async function drivingRoute(
  from: LngLat,
  to: LngLat,
  requestRoadRoute?: RoadRouteRequester,
): Promise<DrivingRoute> {
  if (!requestRoadRoute) {
    return honestStraight(
      from,
      to,
      'Road routing is unavailable. This line is a straight-line fallback.',
    );
  }
  try {
    const result = await requestRoadRoute(from, to);
    if (!result || result.kind !== 'road' || result.line.length < 2) {
      return honestStraight(
        from,
        to,
        result?.fallbackReason ??
          'Road routing was unavailable. This line is a straight-line fallback.',
      );
    }
    return {
      line: snapRouteEnds(result.line, from, to),
      kind: 'road',
      fallbackReason: null,
    };
  } catch {
    return honestStraight(
      from,
      to,
      'Road routing was unavailable. This line is a straight-line fallback.',
    );
  }
}
