import { describe, expect, it } from 'vitest';

import { destinationOf, pickupOf } from '../mock/activity';
import { ratingError } from './ratings';

describe('activity helpers', () => {
  it('reads pickup and destination from a demo route', () => {
    expect(pickupOf('Demo · Ikeja → Computer Village')).toBe('Ikeja');
    expect(destinationOf('Demo · Ikeja → Computer Village')).toBe('Computer Village');
  });

  it('rejects a missing rating', () => {
    expect(ratingError(0)).toMatch(/star/i);
    expect(ratingError(5)).toBeNull();
  });
});
