import { product } from '@drop/shared';
import { colors } from '@drop/ui-tokens';
import { describe, expect, it } from 'vitest';

describe('admin placeholder', () => {
  it('uses the DROP name on the dark yellow theme', () => {
    expect(product.name).toBe('DROP');
    expect(colors.bg).toBe('#040405');
    expect(colors.primary).toBe('#D3782F');
    expect(colors.onPrimary).toBe('#040405');
  });
});
