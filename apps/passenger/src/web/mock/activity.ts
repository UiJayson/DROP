import type { EarningTrip } from '@drop/shared';

/** Extra DEMO row so Activity can show a cancelled status. Not a live trip. */
export const demoCancelledTrip: EarningTrip = {
  id: 'demo-cancelled',
  route: 'Demo · Ikeja → Allen Avenue junction',
  fareKobo: 0,
  when: 'Demo yesterday',
};

export const ACTIVITY_DEMO =
  'DEMO · sample rides, fares, and receipts. Nothing was charged or emailed.';

export function destinationOf(route: string): string {
  const parts = route.split('→');
  return (parts[1] ?? route).trim();
}

export function pickupOf(route: string): string {
  const cleaned = route.replace(/^Demo ·\s*/, '');
  const parts = cleaned.split('→');
  return (parts[0] ?? 'Ikeja').trim();
}
