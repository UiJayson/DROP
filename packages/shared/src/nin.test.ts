import { describe, expect, it } from 'vitest';

import {
  isElevenDigitNin,
  needsProfileName,
  ninApprovalAllowed,
  ninFormatError,
  ninLast4,
  normalizeLicenceNumber,
  normalizePersonName,
  normalizePlate,
  reviewReasonError,
} from './nin';

describe('NIN format', () => {
  it('accepts only 11 digits and never treats a number as verified', () => {
    expect(isElevenDigitNin('12345678901')).toBe(true);
    expect(ninLast4('12345678901')).toBe('8901');
    expect(ninFormatError('12345678901')).toBeNull();
    expect(ninFormatError('123')).toBe('Enter the 11-digit NIN.');
    expect(ninFormatError('12345670000')).toBeNull();
    expect(ninApprovalAllowed('pending')).toBe(false);
    expect(ninApprovalAllowed('failed')).toBe(false);
    expect(ninApprovalAllowed('verified')).toBe(true);
    expect(ninApprovalAllowed('manual_review')).toBe(true);
  });
});

describe('rider application fields', () => {
  it('accepts names, licence numbers, and plates', () => {
    expect(normalizePersonName('  Chinedu   Adeyemi ')).toBe('Chinedu Adeyemi');
    expect(normalizePersonName('A')).toBeNull();
    expect(needsProfileName('New user')).toBe(true);
    expect(needsProfileName('Ada Okonkwo')).toBe(false);
    expect(normalizeLicenceNumber('lsd-102 9384')).toBe('LSD1029384');
    expect(normalizePlate('kja 204 ab')).toBe('KJA204AB');
    expect(normalizePlate('LAG-TEST-001')).toBe('LAG-TEST-001');
    expect(normalizePlate('12')).toBeNull();
  });

  it('requires a short rejection reason', () => {
    expect(reviewReasonError('no')).toBe('Add a short reason for the rider.');
    expect(reviewReasonError('Photo is blurry')).toBeNull();
  });
});
