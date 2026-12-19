import { describe, expect, it } from 'vitest';

import { countedEarningTrips, earningsForPeriod, emptyRiderEarnings } from './earnings';

describe('rider earnings', () => {
  it('shows zero when the rider has no completed trips', () => {
    expect(earningsForPeriod(emptyRiderEarnings, 'today')).toEqual({ kobo: 0, trips: 0 });
    expect(countedEarningTrips(emptyRiderEarnings, 'today')).toEqual([]);
  });

  it('counts only confirmed completed cash fares', () => {
    const earnings = {
      ...emptyRiderEarnings,
      todayKobo: 50000,
      todayTrips: 1,
      trips: [
        {
          tripId: 'trip-1',
          fareKobo: 50000,
          dropoffLabel: 'Computer Village',
          completedAt: '2026-12-19T10:00:00.000Z',
          paymentStatus: 'confirmed',
          counted: true,
        },
        {
          tripId: 'trip-2',
          fareKobo: 40000,
          dropoffLabel: 'Ikeja City Mall',
          completedAt: '2026-12-19T11:00:00.000Z',
          paymentStatus: 'disputed',
          counted: false,
        },
      ],
    };
    expect(earningsForPeriod(earnings, 'today')).toEqual({ kobo: 50000, trips: 1 });
    expect(countedEarningTrips(earnings, 'total').map((trip) => trip.tripId)).toEqual(['trip-1']);
  });
});
