import { describe, expect, it } from 'vitest';

import {
  isFlowPrototype,
  isIsolatedV2Demo,
  isLegacyDemo,
  isLegacyPassenger,
  passengerShareToken,
} from './mode';

describe('passenger route flags', () => {
  it('keeps demo, legacy, and prototype routes isolated', () => {
    const previous = (globalThis as { location?: { search: string } }).location;
    (globalThis as { location?: { search: string } }).location = { search: '?prototype=v2' };
    expect(isIsolatedV2Demo()).toBe(true);
    (globalThis as { location?: { search: string } }).location = { search: '?legacy=1' };
    expect(isLegacyPassenger()).toBe(true);
    expect(isIsolatedV2Demo()).toBe(false);
    (globalThis as { location?: { search: string } }).location = { search: '?demo=legacy' };
    expect(isLegacyDemo()).toBe(true);
    (globalThis as { location?: { search: string } }).location = { search: '?preview=prototype' };
    expect(isFlowPrototype()).toBe(true);
    (globalThis as { location?: { search: string } }).location = {
      search: '?share=' + 'ab'.repeat(24),
    };
    expect(passengerShareToken()).toBe('ab'.repeat(24));
    (globalThis as { location?: { search: string } }).location = { search: '?share=nope' };
    expect(passengerShareToken()).toBeNull();
    (globalThis as { location?: { search: string } }).location = previous;
  });
});
