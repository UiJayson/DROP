import { pickup, quoteForPlace } from '@drop/shared';
import { beforeEach, describe, expect, it } from 'vitest';

import { passengerReducer, seedPassenger } from '../flow';
import { emptyDemo, historyTripFromState, loadDemo, resetDemo, saveDemo } from './store';

describe('demo store', () => {
  beforeEach(() => {
    resetDemo();
  });

  it('starts a new user with an empty ride history', () => {
    const data = emptyDemo();
    expect(data.history).toEqual([]);
    expect(loadDemo().history).toEqual([]);
  });

  it('saves the real pickup address and agreed fare on history rows', () => {
    let state = seedPassenger('home');
    state = passengerReducer(state, { type: 'pickPlace', id: 'shoprite' });
    state = passengerReducer(state, { type: 'request' });
    state = passengerReducer(state, { type: 'showOffers' });
    state = passengerReducer(state, { type: 'chooseOffer', id: 'adaeze' });
    state = passengerReducer(state, { type: 'confirmOffer' });
    state = passengerReducer(state, { type: 'demoBoarded' });
    state = passengerReducer(state, { type: 'demoArrived' });
    state = passengerReducer(state, { type: 'demoPaid' });
    state = passengerReducer(state, { type: 'setStars', stars: 5 });

    const trip = historyTripFromState(state, pickup.title);
    expect(trip.from).toBe(pickup.title);
    expect(trip.from).not.toBe('Your pickup');
    expect(trip.to).toBe('Shoprite Festac');
    expect(trip.fareKobo).toBe(quoteForPlace('shoprite')?.midpointKobo);
    expect(trip.rider).toBe('Adaeze');
  });

  it('round-trips history through local storage without seeding fake trips', () => {
    const data = emptyDemo();
    data.history = [
      {
        id: 'trip-1',
        when: 'Just now',
        from: pickup.title,
        to: 'Alaba International',
        placeId: 'alaba',
        fareKobo: 150_000,
        rider: 'Adaeze',
        stars: 5,
      },
    ];
    saveDemo(data);
    expect(loadDemo().history).toEqual(data.history);
  });
});
