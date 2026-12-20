import { emptyRiderEarnings } from '@drop/shared';
import { describe, expect, it } from 'vitest';

import { listRiderEarnings } from './earnings';
import { mockDropClient } from './mock-client';

describe('rider earnings service boundary', () => {
  it('returns zeros when the RPC has no completed cash trips', async () => {
    const client = mockDropClient({
      rpc: () => ({ data: null, error: null }),
    });
    await expect(listRiderEarnings(client)).resolves.toEqual(emptyRiderEarnings);
  });

  it('parses counted completed trips and surfaces a suspended-rider error', async () => {
    const client = mockDropClient({
      rpc: () => ({
        data: {
          todayKobo: 50000,
          weekKobo: 50000,
          totalKobo: 50000,
          todayTrips: 1,
          weekTrips: 1,
          totalTrips: 1,
          trips: [
            {
              tripId: 'trip-1',
              fareKobo: 50000,
              dropoffLabel: 'Ikeja City Mall',
              completedAt: '2026-12-19T10:20:00.000Z',
              paymentStatus: 'confirmed',
              counted: true,
            },
          ],
        },
        error: null,
      }),
    });
    await expect(listRiderEarnings(client)).resolves.toMatchObject({
      todayKobo: 50000,
      totalTrips: 1,
    });

    const blocked = mockDropClient({
      rpc: () => ({ data: null, error: { message: 'This rider account is paused.' } }),
    });
    await expect(listRiderEarnings(blocked)).rejects.toThrow(/paused/);
  });
});
