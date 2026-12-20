import { SAMPLE_PICKUP_MESSAGE, canRequestPickup, type PickupSource } from './pickup';

/** Blocks a live request until destination, pickup confirmation, and zone checks pass. */
export function bookingRequestBlocker(input: {
  hasDestination: boolean;
  pickupSource: PickupSource;
  zoneIssue: string | null;
}): string | null {
  if (!input.hasDestination) {
    return 'Choose a destination first.';
  }
  if (!canRequestPickup(input.pickupSource)) {
    return SAMPLE_PICKUP_MESSAGE;
  }
  return input.zoneIssue;
}
