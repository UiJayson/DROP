import { describe, expect, it } from 'vitest';

import { initialRiderDemo, riderDemoReducer } from './rider';

describe('rider demo service', () => {
  it('accepts a sample request only while online and records cash locally', () => {
    let state = initialRiderDemo();
    state = riderDemoReducer(state, { type: 'toggleOnline' });
    state = riderDemoReducer(state, { type: 'accept', id: 'req-1' });
    expect(state.phase).toBe('idle');
    expect(state.notice).toMatch(/online/i);
    state = riderDemoReducer(state, { type: 'toggleOnline' });
    state = riderDemoReducer(state, { type: 'accept', id: 'req-1' });
    expect(state.phase).toBe('pickup');
    expect(state.active?.id).toBe('req-1');
    state = riderDemoReducer(state, { type: 'arrived' });
    state = riderDemoReducer(state, { type: 'startTrip' });
    state = riderDemoReducer(state, { type: 'endTrip' });
    const before = state.earnedKobo;
    state = riderDemoReducer(state, { type: 'cashReceived' });
    expect(state.phase).toBe('idle');
    expect(state.earnedKobo).toBeGreaterThan(before);
    expect(state.notice).toMatch(/Nothing was paid out/);
  });

  it('declines and counters without leaving the sample queue empty of honesty', () => {
    let state = initialRiderDemo();
    state = riderDemoReducer(state, { type: 'decline', id: 'req-2' });
    expect(state.requests.some((item) => item.id === 'req-2')).toBe(false);
    state = riderDemoReducer(state, { type: 'openCounter', id: 'req-1' });
    state = riderDemoReducer(state, { type: 'sendCounter' });
    expect(state.notice).toMatch(/No passenger sees it/);
  });
});
