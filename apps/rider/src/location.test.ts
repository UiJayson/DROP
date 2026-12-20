import { describe, expect, it } from 'vitest';

import { matchingPing } from './matching-fix';
import { readLocationFix } from '@drop/shared';

describe('rider live location', () => {
  it('does not turn a failed GPS read into a matching ping', () => {
    const missing = readLocationFix(null);
    expect(missing.ok).toBe(false);
    expect(matchingPing(null).send).toBe(false);
  });
});
