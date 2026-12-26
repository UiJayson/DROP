import type { EarningTrip } from '@drop/shared';

export const demoCancelledTrip: EarningTrip = {
  id: 'trip-cancelled-1',
  route: 'Ikeja → Allen Avenue junction',
  fareKobo: 0,
  when: 'Yesterday',
};

export function destinationOf(route: string): string {
  const parts = route.split('→');
  return (parts[1] ?? route).trim();
}

export function pickupOf(route: string): string {
  const cleaned = route.replace(/^Demo ·\s*/i, '');
  const parts = cleaned.split('→');
  return (parts[0] ?? 'Ikeja').trim();
}
