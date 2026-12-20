import {
  parseRoadRouteResult,
  straightLineEstimateM,
  type LatLng,
  type RoadRouteResult,
} from '@drop/shared';

import type { DropSupabase } from './supabase';

export async function requestRoadRoute(
  client: DropSupabase,
  origin: LatLng,
  destination: LatLng,
): Promise<RoadRouteResult> {
  const fallback: RoadRouteResult = {
    kind: 'straight',
    configured: false,
    distanceM: straightLineEstimateM(origin, destination),
    source: 'estimate',
    line: [
      [origin.lng, origin.lat],
      [destination.lng, destination.lat],
    ],
    fallbackReason: 'Road routing is unavailable.',
  };

  try {
    const { data, error } = await client.functions.invoke('route-proxy', {
      body: { origin, destination },
    });
    if (error) {
      return { ...fallback, fallbackReason: error.message || fallback.fallbackReason };
    }
    return parseRoadRouteResult(data) ?? fallback;
  } catch (error) {
    return {
      ...fallback,
      fallbackReason: error instanceof Error ? error.message : fallback.fallbackReason,
    };
  }
}
