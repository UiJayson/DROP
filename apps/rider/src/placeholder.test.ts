import { product } from '@drop/shared';
import { colors } from '@drop/ui-tokens';
import { describe, expect, it } from 'vitest';

describe('rider placeholder', () => {
  it('uses the DROP name on the dark yellow theme', () => {
    expect(product.name).toBe('DROP');
    expect(product.tagline).toContain('Lagos');
    expect(colors.bg).toBe('#040405');
    expect(colors.primary).toBe('#D3782F');
    expect(colors.textPrimary).toBe('#E9E9E9');
  });
});
