import { describe, expect, it } from 'vitest';

import {
  cacheRoadDistance,
  createRideRequest,
  expireMatching,
  fareQuote,
  selectRideOffer,
  submitRideOffer,
} from './booking';
import { mockDropClient } from './mock-client';

const pickup = { lat: 6.60123, lng: 3.35123 };
const dropoff = { lat: 6.61678, lng: 3.34891 };

describe('booking service boundary', () => {
  it('asks fare_quote with rounded coordinates and rejects a client cache write', async () => {
    const calls: { name: string; args: Record<string, unknown> }[] = [];
    const client = mockDropClient({
      rpc: (name, args) => {
        calls.push({ name, args });
        return {
          data: {
            distanceM: 1800,
            distanceSource: 'estimate',
            rawKobo: 47000,
            midpointKobo: 50000,
            suggestedLowKobo: 40000,
            suggestedHighKobo: 60000,
            minKobo: 30000,
            zoneId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
          },
          error: null,
        };
      },
    });

    const quote = await fareQuote(client, pickup, dropoff);
    expect(quote.minKobo).toBe(30000);
    expect(calls[0]?.name).toBe('fare_quote');
    expect(calls[0]?.args.p_pickup_lat).toBe(6.60123);
    await expect(cacheRoadDistance(client, pickup, dropoff, 12_000)).rejects.toThrow(/server/);
    await expect(expireMatching(client)).rejects.toThrow(/server/);
  });

  it('surfaces network, duplicate-select, and offer failures from the RPC', async () => {
    const failing = mockDropClient({
      rpc: () => ({ data: null, error: { message: 'network timeout' } }),
    });
    await expect(
      createRideRequest(failing, {
        pickup,
        pickupNote: 'Allen Avenue',
        dropoff,
        dropoffLabel: 'Ikeja City Mall',
        offerKobo: 50000,
      }),
    ).rejects.toThrow(/timeout/);
    await expect(selectRideOffer(failing, 'offer-1')).rejects.toThrow(/timeout/);
    await expect(submitRideOffer(failing, 'req-1', 'accept', 50000)).rejects.toThrow(/timeout/);
  });

  it('returns a locked fare and boarding PIN after select_offer', async () => {
    const client = mockDropClient({
      rpc: (name) => {
        expect(name).toBe('select_offer');
        return {
          data: {
            tripId: 'trip-1',
            offerId: 'offer-1',
            agreedFareKobo: 50000,
            pin: '4821',
            riderId: 'rider-1',
          },
          error: null,
        };
      },
    });
    await expect(selectRideOffer(client, 'offer-1')).resolves.toMatchObject({
      tripId: 'trip-1',
      pin: '4821',
      agreedFareKobo: 50000,
    });
  });
});
