import { describe, expect, it } from 'vitest';

import {
  callUrl,
  isReportCategory,
  isShareToken,
  readSupportPhone,
  shareTokenFromSearch,
  shareTripUrl,
} from './safety';

describe('passenger safety helpers', () => {
  it('accepts only opaque hex share tokens', () => {
    expect(isShareToken('a'.repeat(48))).toBe(true);
    expect(isShareToken('trip-id-and-pin')).toBe(false);
    expect(shareTokenFromSearch('?share=' + 'ab'.repeat(24))).toBe('ab'.repeat(24));
    expect(shareTokenFromSearch('?share=not-a-token')).toBeNull();
  });

  it('builds a tel link only for a real E.164 number', () => {
    expect(callUrl('+2348000000002')).toBe('tel:+2348000000002');
    expect(callUrl('08000000002')).toBeNull();
    expect(callUrl(null)).toBeNull();
    expect(readSupportPhone(' +2348000000099 ')).toBe('+2348000000099');
    expect(readSupportPhone('')).toBeNull();
  });

  it('keeps report categories controlled and share URLs free of trip credentials', () => {
    expect(isReportCategory('safety')).toBe(true);
    expect(isReportCategory('pin')).toBe(false);
    expect(shareTripUrl('https://drop.example', 'ab'.repeat(24))).toBe(
      'https://drop.example/?share=' + 'ab'.repeat(24),
    );
    expect(shareTripUrl('https://drop.example', 'short')).toBeNull();
  });
});
