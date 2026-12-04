import { describe, expect, it } from 'vitest';

import { demoPanelDepth, parentDemoPanel } from './shell';
import { emptyDemo, resetDemo, saveDemo, loadDemo } from './store';

describe('demo navigation panels', () => {
  it('stacks account panels so back returns to the parent', () => {
    expect(parentDemoPanel('tripDetail')).toBe('history');
    expect(parentDemoPanel('history')).toBe('account');
    expect(parentDemoPanel('editProfile')).toBe('account');
    expect(parentDemoPanel('settings')).toBe('account');
    expect(parentDemoPanel('notifications')).toBe('app');
    expect(parentDemoPanel('safety')).toBe('app');
    expect(demoPanelDepth('tripDetail')).toBeGreaterThan(demoPanelDepth('history'));
    expect(demoPanelDepth('account')).toBeGreaterThan(demoPanelDepth('app'));
  });

  it('clears the signed-in demo user and in-progress trip on sign-out data', () => {
    resetDemo();
    const signedIn = emptyDemo();
    signedIn.user = {
      name: 'Ada',
      phone: '+2348012345678',
      phoneMask: '+234 80 ••• ••78',
    };
    signedIn.trip = {
      route: 'searching',
      area: 'festac',
      notified: false,
      query: '',
      placeId: 'alaba',
      forOther: false,
      riderFor: '',
      landmark: '',
      offerKobo: 150_000,
      autoAccept: false,
      offerId: null,
      hiddenOfferIds: [],
      serverMinKobo: null,
      live: true,
      paid: false,
      dispute: false,
      stars: 0,
      tags: [],
      notice: null,
    };
    saveDemo(signedIn);

    const cleared = { ...loadDemo(), user: null, trip: null };
    saveDemo(cleared);
    const next = loadDemo();
    expect(next.user).toBeNull();
    expect(next.trip).toBeNull();
    // Signed-out demo must not resume a protected booking route.
    expect(next.user ?? next.trip).toBeNull();
  });
});
