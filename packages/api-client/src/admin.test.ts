import { describe, expect, it } from 'vitest';

import { adminUnlockTripPin, listAdminReports, listAdminTrips } from './admin';
import { mockDropClient } from './mock-client';

describe('admin operations service boundary', () => {
  it('maps live trips, including PIN lockout, for the operations queue', async () => {
    const client = mockDropClient({
      from: (table) => {
        if (table === 'trips') {
          return {
            select: () => ({
              order: () => ({
                limit: async () => ({
                  data: [
                    {
                      id: 'trip-1',
                      request_id: 'req-1',
                      passenger_id: 'p1',
                      rider_id: 'r1',
                      status: 'arrived',
                      agreed_fare_kobo: 50000,
                      pin_attempts: 3,
                      pin_locked_at: '2026-12-19T10:10:00.000Z',
                      assigned_at: '2026-12-19T10:00:00.000Z',
                      completed_at: null,
                      cancelled_at: null,
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'profiles') {
          return {
            select: () => ({
              in: async () => ({
                data: [
                  { id: 'p1', full_name: 'Ada' },
                  { id: 'r1', full_name: 'Chinedu' },
                ],
                error: null,
              }),
            }),
          };
        }
        if (table === 'ride_requests') {
          return {
            select: () => ({
              in: async () => ({
                data: [{ id: 'req-1', dropoff_label: 'Ikeja City Mall' }],
                error: null,
              }),
            }),
          };
        }
        throw new Error(table);
      },
    });

    await expect(listAdminTrips(client)).resolves.toEqual([
      expect.objectContaining({
        id: 'trip-1',
        pinLocked: true,
        passengerName: 'Ada',
        riderName: 'Chinedu',
        dropoffLabel: 'Ikeja City Mall',
      }),
    ]);
  });

  it('lists safety reports and refuses an unlock RPC failure', async () => {
    const client = mockDropClient({
      from: (table) => {
        if (table === 'reports') {
          return {
            select: () => ({
              order: () => ({
                limit: async () => ({
                  data: [
                    {
                      id: 'rep-1',
                      trip_id: 'trip-1',
                      reporter_id: 'p1',
                      category: 'pin_lockout',
                      details: 'Rider locked the PIN',
                      status: 'open',
                      created_at: '2026-12-19T10:12:00.000Z',
                    },
                  ],
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === 'profiles') {
          return {
            select: () => ({
              in: async () => ({
                data: [{ id: 'p1', full_name: 'Ada' }],
                error: null,
              }),
            }),
          };
        }
        throw new Error(table);
      },
      rpc: () => ({ data: null, error: { message: 'Only an active admin can unlock a PIN.' } }),
    });

    await expect(listAdminReports(client)).resolves.toEqual([
      expect.objectContaining({ id: 'rep-1', category: 'pin_lockout', reporterName: 'Ada' }),
    ]);
    await expect(adminUnlockTripPin(client, 'trip-1', 'Passenger confirmed')).rejects.toThrow(
      /active admin/,
    );
  });
});
