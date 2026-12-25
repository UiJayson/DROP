import { describe, expect, it } from 'vitest';

import { cardError, contactError, maskLast4, profileError, promoError } from './validate';

describe('account validation', () => {
  it('rejects a short profile name and a bad email', () => {
    expect(profileError('A', '', '08030002194')).toMatch(/name/i);
    expect(profileError('Ada Lovelace', 'not-an-email', '08030002194')).toMatch(/email/i);
    expect(profileError('Ada Lovelace', 'ada@example.com', '08030002194')).toBeNull();
  });

  it('rejects an empty promo and a short card suffix', () => {
    expect(promoError('')).toMatch(/promo/i);
    expect(promoError('DROP10')).toBeNull();
    expect(cardError('12')).toMatch(/4 digits/);
    expect(maskLast4('4242')).toBe('•••• 4242');
  });

  it('rejects an emergency contact without a phone', () => {
    expect(contactError('Bola', '12')).toMatch(/phone/i);
    expect(contactError('Bola', '08031112222')).toBeNull();
  });
});
