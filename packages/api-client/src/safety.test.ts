import { describe, expect, it } from 'vitest';

import { mockDropClient } from './mock-client';
import {
  createTripShare,
  listMyTrips,
  loadSharedTrip,
  submitTripRating,
  submitTripReport,
} from './safety';

const token = 'ab'.repeat(24);

describe('passenger safety service boundary', () => {
  it('creates an opaque share token and hides another passenger trip', async () => {
    const client = mockDropClient({
      rpc: (name, args) => {
        if (name === 'create_trip_share') {
          expect(args.p_trip_id).toBe('trip-1');
          return {
            data: { token, expiresAt: '2026-12-19T18:00:00.000Z', tripId: 'trip-1' },
            error: null,
          };
        }
        if (name === 'shared_trip_view') {
          return { data: { ok: false, reason: 'unavailable' }, error: null };
        }
        return { data: null, error: { message: `unexpected ${name}` } };
      },
    });

    await expect(createTripShare(client, 'trip-1')).resolves.toMatchObject({ token });
    await expect(loadSharedTrip(client, 'not-a-token')).resolves.toEqual({
      ok: false,
      reason: 'unavailable',
    });
    await expect(loadSharedTrip(client, token)).resolves.toMatchObject({ ok: false });
  });

  it('rejects an unknown report category and a rating RPC failure', async () => {
    const client = mockDropClient({
      rpc: (name) => {
        if (name === 'submit_trip_report') {
          return {
            data: { id: 'rep-1', tripId: 'trip-1', category: 'safety', status: 'open' },
            error: null,
          };
        }
        return { data: null, error: { message: 'rating is only allowed after completion' } };
      },
    });

    await expect(submitTripReport(client, 'trip-1', 'pin', 'too short')).rejects.toThrow(
      /category/,
    );
    await expect(
      submitTripReport(client, 'trip-1', 'safety', 'The rider took a wrong turn.'),
    ).resolves.toMatchObject({
      id: 'rep-1',
    });
    await expect(submitTripRating(client, 'trip-1', 5, ['Safe'])).rejects.toThrow(/completion/);
  });

  it('lists only the signed-in passenger history payload', async () => {
    const client = mockDropClient({
      rpc: (name) => {
        expect(name).toBe('list_my_trips');
        return {
          data: [
            {
              tripId: 'trip-1',
              status: 'completed',
              fareKobo: 50000,
              dropoffLabel: 'Ikeja City Mall',
              riderName: 'Chinedu',
              plate: 'LAG-TEST-001',
              assignedAt: '2026-12-19T10:00:00.000Z',
              completedAt: '2026-12-19T10:20:00.000Z',
              cancelledAt: null,
              alreadyRated: false,
            },
          ],
          error: null,
        };
      },
    });
    await expect(listMyTrips(client)).resolves.toHaveLength(1);
  });
});
