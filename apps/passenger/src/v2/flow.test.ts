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

  it('books a sample Ikeja trip and will not go under the minimum fare', () => {
    let state = initialV2State();
    state = { ...state, route: 'home' };
    state = v2Reducer(state, { type: 'pickPlace', id: 'restricted-block' });
    expect(state.route).toBe('home');
    expect(state.notice).toMatch(/does not run/);
    state = v2Reducer(state, { type: 'pickPlace', id: 'ikeja-mall' });
    expect(state.route).toBe('pickup');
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
});
