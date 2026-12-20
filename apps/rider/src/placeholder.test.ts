import { product } from '@drop/shared';
import { colors } from '@drop/ui-tokens';
import { describe, expect, it } from 'vitest';

describe('rider visual system', () => {
  it('uses the DROP name on black, white, and restrained blue', () => {
    expect(product.name).toBe('DROP');
    expect(product.tagline).toContain('Lagos');
    expect(colors.bg).toBe('#09090B');
    expect(colors.primary).toBe('#1D4ED8');
    expect(colors.textPrimary).toBe('#F5F5F7');
    expect(colors.primary).not.toBe('#FFE14A');
    expect(colors.primary).not.toBe('#DE7E2B');
  });
});
