export type LngLat = { lng: number; lat: number };

export type DrivingRoute = {
  line: [number, number][];
  kind: 'road' | 'straight';
};

/** Public OSRM demo. No key. A failure falls back to a straight line. */
const OSRM = 'https://router.project-osrm.org/route/v1/driving';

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
 * origin glyph. OSRM's snapped road vertices are kept (dropping the ones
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

export async function drivingRoute(
  from: LngLat,
  to: LngLat,
  fetchImpl: typeof fetch = fetch,
): Promise<DrivingRoute> {
  const url = `${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
  try {
    const response = await fetchImpl(url);
    if (!response.ok) {
      throw new Error(`osrm ${response.status}`);
    }
    const line = parseOsrm(await response.json());
    if (!line) {
      throw new Error('osrm empty');
    }
    return { line: snapRouteEnds(line, from, to), kind: 'road' };
  } catch {
    return { line: straightLine(from, to), kind: 'straight' };
  }
}
