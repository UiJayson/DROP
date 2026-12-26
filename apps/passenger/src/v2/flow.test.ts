import { describe, expect, it } from 'vitest';

import { isDesignV2 } from './flag';
import {
  DEMO_OTP,
  clockMinutes,
  formatClock,
  initialV2State,
  rideMinutes,
  v2Reducer,
} from './flow';

describe('design v2 flow', () => {
  it('signs in with the demo code and never treats it as a text', () => {
    let state = v2Reducer(initialV2State(), { type: 'continue' });
    expect(state.route).toBe('phone');
    state = v2Reducer(state, { type: 'sendCode' });
    expect(state.route).toBe('phone');
    expect(state.notice).toMatch(/No text is sent/);
    state = v2Reducer(state, { type: 'editPhone', value: '0803 000 2194' });
    state = v2Reducer(state, { type: 'sendCode' });
    expect(state.route).toBe('otp');
    state = v2Reducer(state, { type: 'editOtp', value: '000000' });
    state = v2Reducer(state, { type: 'verify' });
    expect(state.route).toBe('otp');
    expect(state.notice).toContain(DEMO_OTP);
    state = v2Reducer(state, { type: 'editOtp', value: DEMO_OTP });
    state = v2Reducer(state, { type: 'verify' });
    expect(state.route).toBe('home');
  });

  it('books a trip without service-area blocking and will not go under the minimum fare', () => {
    let state = initialV2State();
    state = { ...state, route: 'home' };
    state = v2Reducer(state, { type: 'pickPlace', id: 'ikeja-mall' });
    expect(state.route).toBe('pickup');
    // Confirm a pickup outside the Ikeja test rectangle succeeds while restrictions are disabled.
    state = v2Reducer(state, {
      type: 'pickPickup',
      lat: 6.4368,
      lng: 3.4169,
      label: 'Radisson Blu Anchorage Hotel Lagos',
    });
    state = v2Reducer(state, { type: 'confirmPickup' });
    expect(state.route).toBe('choose');
    const minSteps = 80;
    for (let i = 0; i < minSteps; i += 1) {
      state = v2Reducer(state, { type: 'stepFare', direction: -1 });
    }
    expect(state.offerKobo).toBeGreaterThanOrEqual(30_000);
    state = v2Reducer(state, { type: 'stepFare', direction: 1 });
    state = v2Reducer(state, { type: 'request' });
    expect(state.route).toBe('finding');
    state = v2Reducer(state, { type: 'showOffers' });
    state = v2Reducer(state, { type: 'acceptOffer', id: 'adaeze' });
    expect(state.route).toBe('trip');
    expect(state.agreedKobo).toBe(state.offerKobo);
    state = v2Reducer(state, { type: 'boarded' });
    state = v2Reducer(state, { type: 'endTrip' });
    state = v2Reducer(state, { type: 'paid' });
    expect(state.route).toBe('rate');
    state = v2Reducer(state, { type: 'finish' });
    expect(state.notice).toMatch(/star/);
    state = v2Reducer(state, { type: 'setStars', stars: 5 });
    state = v2Reducer(state, { type: 'finish' });
    expect(state.route).toBe('home');
    expect(state.past[0]?.route).toMatch(/Ikeja City Mall/);
  });

  it('walks back down the stack and closes a sheet first', () => {
    let state = v2Reducer(initialV2State(), { type: 'continue' });
    state = v2Reducer(state, { type: 'sheet', sheet: 'cash' });
    state = v2Reducer(state, { type: 'back' });
    expect(state.sheet).toBe('none');
    expect(state.route).toBe('phone');
    state = v2Reducer(state, { type: 'back' });
    expect(state.route).toBe('welcome');
  });

  it('turns a clock forward across noon', () => {
    expect(formatClock(clockMinutes(9, 41, 'am') + 45)).toBe('10:26 AM');
    expect(formatClock(clockMinutes(11, 50, 'pm') + 20)).toBe('12:10 AM');
    expect(rideMinutes(8_400)).toBeGreaterThan(8);
  });

  it('reads only the v2 query flag', () => {
    const previous = (globalThis as { location?: { search: string } }).location;
    (globalThis as { location?: { search: string } }).location = { search: '?prototype=v2' };
    expect(isDesignV2()).toBe(true);
    (globalThis as { location?: { search: string } }).location = { search: '?preview=prototype' };
    expect(isDesignV2()).toBe(false);
    (globalThis as { location?: { search: string } }).location = previous;
  });

  it('starts with an empty pickup and keeps pickup and destination independent', () => {
    let state = initialV2State();
    expect(state.pickupQuery).toBe('');
    expect(state.pickupLabel).toBeNull();
    expect(state.pickupSet).toBe(false);
    expect(state.userLocated).toBe(false);

    // Selecting a pickup sets coordinates and label.
    state = v2Reducer(state, {
      type: 'pickPickup',
      lat: 6.4368,
      lng: 3.4169,
      label: 'Radisson Blu Anchorage Hotel Lagos',
    });
    expect(state.pickupSet).toBe(true);
    expect(state.pickupQuery).toBe('Radisson Blu Anchorage Hotel Lagos');

    // Selecting a destination preserves the chosen pickup.
    state = v2Reducer(state, { type: 'pickPlace', id: 'ikeja-mall' });
    expect(state.placeId).toBe('ikeja-mall');
    expect(state.pickupQuery).toBe('Radisson Blu Anchorage Hotel Lagos');

    // Clearing pickup leaves it completely empty (never restores Allen Avenue) and keeps destination.
    state = v2Reducer(state, { type: 'editPickupQuery', query: '' });
    expect(state.pickupQuery).toBe('');
    expect(state.pickupLabel).toBeNull();
    expect(state.pickupSet).toBe(false);
    expect(state.placeId).toBe('ikeja-mall');

    // Clearing destination leaves destination empty and keeps pickup untouched.
    state = v2Reducer(state, {
      type: 'pickPickup',
      lat: 6.4368,
      lng: 3.4169,
      label: 'Radisson Blu Anchorage Hotel Lagos',
    });
    state = v2Reducer(state, { type: 'search', query: '' });
    expect(state.query).toBe('');
    expect(state.placeId).toBeNull();
    expect(state.pickupQuery).toBe('Radisson Blu Anchorage Hotel Lagos');
    expect(state.pickupSet).toBe(true);

    // Failed geolocation never injects Allen Avenue.
    state = v2Reducer(initialV2State(), { type: 'setUser', lat: 0, lng: 0, located: false });
    expect(state.pickupSet).toBe(false);
    expect(state.pickupQuery).toBe('');
    expect(state.userLocated).toBe(false);
  });
});
