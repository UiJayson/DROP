import { emptyRiderEarnings, riderMayOperate } from '@drop/shared';
import { describe, expect, it } from 'vitest';

import { incomingInboxRequest, inboxOutcome, keepInboxRow } from './board-inbox';
import { matchingPing } from './matching-fix';
import { riderSessionView } from './session-gate';

const openRequest = {
  requestId: 'req-1',
  passengerName: 'Ada',
  pickupNote: null,
  dropoffLabel: 'Ikeja City Mall',
  pickupLat: 6.601,
  pickupLng: 3.351,
  distanceToPickupM: 400,
  tripDistanceM: 1800,
  offerKobo: 50000,
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  radiusM: 1500,
  myOfferId: null,
  myOfferStatus: null,
};

describe('RiderSession suspension and GPS gates', () => {
  it('blocks a suspended profile even when KYC is approved', () => {
    expect(
      riderSessionView({
        configured: true,
        ready: true,
        signedIn: true,
        profile: { status: 'suspended' },
        riderStatus: 'approved',
        signInError: false,
        editing: false,
      }),
    ).toBe('suspended');
    expect(riderMayOperate('suspended', 'approved')).toBe(false);
    expect(riderMayOperate('active', 'approved')).toBe(true);
  });

  it('keeps preview, pending, and home states distinct', () => {
    expect(
      riderSessionView({
        configured: false,
        ready: true,
        signedIn: false,
        profile: undefined,
        riderStatus: undefined,
        signInError: false,
        editing: false,
      }),
    ).toBe('preview');
    expect(
      riderSessionView({
        configured: true,
        ready: true,
        signedIn: true,
        profile: { status: 'active' },
        riderStatus: 'pending',
        signInError: false,
        editing: false,
      }),
    ).toBe('pending');
    expect(
      riderSessionView({
        configured: true,
        ready: true,
        signedIn: true,
        profile: { status: 'active' },
        riderStatus: 'approved',
        signInError: false,
        editing: false,
      }),
    ).toBe('home');
  });

  it('does not invent earnings or a matching ping without a device fix', () => {
    expect(emptyRiderEarnings.totalKobo).toBe(0);
    expect(matchingPing(null).send).toBe(false);
  });
});

describe('BoardProvider inbox', () => {
  it('offers the first unskipped request and reports selected or lost outcomes', () => {
    expect(keepInboxRow(openRequest, Date.now())).toBe(true);
    expect(
      keepInboxRow(
        { ...openRequest, expiresAt: new Date(Date.now() - 1_000).toISOString() },
        Date.now(),
      ),
    ).toBe(false);
    expect(incomingInboxRequest([openRequest], [])?.requestId).toBe('req-1');
    expect(incomingInboxRequest([openRequest], ['req-1'])).toBeNull();
    expect(inboxOutcome([{ ...openRequest, myOfferId: 'off-1', myOfferStatus: 'selected' }])).toBe(
      'selected',
    );
    expect(inboxOutcome([{ ...openRequest, myOfferId: 'off-1', myOfferStatus: 'expired' }])).toBe(
      'lost',
    );
  });
});
