export type RiderEarningTrip = {
  tripId: string;
  fareKobo: number;
  dropoffLabel: string;
  completedAt: string;
  paymentStatus: string;
  counted: boolean;
};

export type RiderEarnings = {
  todayKobo: number;
  weekKobo: number;
  totalKobo: number;
  todayTrips: number;
  weekTrips: number;
  totalTrips: number;
  trips: RiderEarningTrip[];
};

export const emptyRiderEarnings: RiderEarnings = {
  todayKobo: 0,
  weekKobo: 0,
  totalKobo: 0,
  todayTrips: 0,
  weekTrips: 0,
  totalTrips: 0,
  trips: [],
};

/** Cash totals come only from confirmed completed trips. Never invent a fare. */
export function earningsForPeriod(
  earnings: RiderEarnings,
  period: 'today' | 'week' | 'total',
): { kobo: number; trips: number } {
  if (period === 'today') {
    return { kobo: earnings.todayKobo, trips: earnings.todayTrips };
  }
  if (period === 'week') {
    return { kobo: earnings.weekKobo, trips: earnings.weekTrips };
  }
  return { kobo: earnings.totalKobo, trips: earnings.totalTrips };
}

export function countedEarningTrips(
  earnings: RiderEarnings,
  period: 'today' | 'week' | 'total',
  nowMs = Date.now(),
): RiderEarningTrip[] {
  const start = periodStartMs(period, nowMs);
  return earnings.trips.filter((trip) => {
    if (!trip.counted) {
      return false;
    }
    if (period === 'total') {
      return true;
    }
    return Date.parse(trip.completedAt) >= start;
  });
}

function periodStartMs(period: 'today' | 'week' | 'total', nowMs: number): number {
  if (period === 'total') {
    return 0;
  }
  const lagos = new Date(nowMs + 60 * 60 * 1000);
  if (period === 'today') {
    return (
      Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), lagos.getUTCDate()) - 60 * 60 * 1000
    );
  }
  const day = lagos.getUTCDay();
  const mondayOffset = day === 0 ? 6 : day - 1;
  return (
    Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth(), lagos.getUTCDate() - mondayOffset) -
    60 * 60 * 1000
  );
}
