import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { bookingRequestBlocker } from './booking-gate';
import { liveTripActionState } from './live-trip-actions';
import { passengerSessionView } from './session-gate';
import { DEMO_OTP } from './v2/flow';

const root = dirname(fileURLToPath(import.meta.url));
const sessionSource = readFileSync(join(root, 'session.tsx'), 'utf8');
const liveSource = readFileSync(join(root, 'v2/LiveDesignV2.tsx'), 'utf8');
const liveAuthSource = readFileSync(join(root, 'v2/LiveAuth.tsx'), 'utf8');

describe('PassengerSession gate', () => {
  it('keeps live, preview, and demo routes apart', () => {
    expect(
      passengerSessionView({
        configured: false,
        unified: true,
        preview: null,
        localPreview: null,
        ready: true,
        signedIn: false,
        profile: null,
        signInError: false,
      }),
    ).toBe('live-keys-missing');
    expect(
      passengerSessionView({
        configured: false,
        unified: false,
        preview: null,
        localPreview: null,
        ready: true,
        signedIn: false,
        profile: null,
        signInError: false,
      }),
    ).toBe('demo');
    expect(
      passengerSessionView({
        configured: true,
        unified: true,
        preview: null,
        localPreview: null,
        ready: true,
        signedIn: true,
        profile: { status: 'suspended', fullName: 'Ada' },
        signInError: false,
      }),
    ).toBe('suspended');
    expect(
      passengerSessionView({
        configured: true,
        unified: true,
        preview: null,
        localPreview: null,
        ready: true,
        signedIn: true,
        profile: { status: 'active', fullName: 'Ada Okonkwo' },
        signInError: false,
      }),
    ).toBe('app');
  });

  it('does not accept the labelled demo OTP on the live path', () => {
    expect(sessionSource).toContain('passengerSessionView');
    expect(sessionSource).not.toContain(DEMO_OTP);
    expect(liveAuthSource).not.toContain(DEMO_OTP);
    expect(liveSource).toContain('submitTripRating');
    expect(liveSource).toContain('createTripShare');
    expect(liveSource).toContain('booking.raise');
    expect(liveSource).toContain('booking.keepWaiting');
    expect(liveSource).toContain('hiddenOfferIds');
  });
});

describe('BookingProvider request gate', () => {
  it('blocks an unconfirmed sample pickup, a missing destination, and a zone miss', () => {
    expect(
      bookingRequestBlocker({
        hasDestination: false,
        pickupSource: 'device',
        zoneIssue: null,
      }),
    ).toMatch(/destination/);
    expect(
      bookingRequestBlocker({
        hasDestination: true,
        pickupSource: 'sample',
        zoneIssue: null,
      }),
    ).toMatch(/Allen Avenue/);
    expect(
      bookingRequestBlocker({
        hasDestination: true,
        pickupSource: 'confirmed-sample',
        zoneIssue: 'That drop-off is outside the live DROP service area.',
      }),
    ).toMatch(/outside/);
    expect(
      bookingRequestBlocker({
        hasDestination: true,
        pickupSource: 'device',
        zoneIssue: null,
      }),
    ).toBeNull();
  });
});

describe('LiveTripScreen safety actions', () => {
  it('shows the PIN, lockout, share, and rating states from the live trip', () => {
    const assigned = liveTripActionState({
      status: 'assigned',
      pinLocked: false,
      riderPhone: '+2348000000002',
      alreadyRated: false,
      supportPhone: '+2348000000099',
    });
    expect(assigned.showPin).toBe(true);
    expect(assigned.canShare).toBe(true);
    expect(assigned.canRate).toBe(false);
    expect(assigned.riderCallUrl).toBe('tel:+2348000000002');

    const locked = liveTripActionState({
      status: 'arrived',
      pinLocked: true,
      riderPhone: null,
      alreadyRated: false,
      supportPhone: null,
    });
    expect(locked.pinLocked).toBe(true);
    expect(locked.riderCallUrl).toBeNull();

    const completed = liveTripActionState({
      status: 'completed',
      pinLocked: false,
      riderPhone: '+2348000000002',
      alreadyRated: false,
      supportPhone: null,
    });
    expect(completed.canRate).toBe(true);
    expect(completed.canShare).toBe(false);
    expect(
      liveTripActionState({
        status: 'completed',
        pinLocked: false,
        riderPhone: null,
        alreadyRated: true,
        supportPhone: null,
      }).canRate,
    ).toBe(false);
  });
});
