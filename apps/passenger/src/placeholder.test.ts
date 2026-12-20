import { product } from '@drop/shared';
import { colors } from '@drop/ui-tokens';
import { describe, expect, it } from 'vitest';

describe('passenger shared tokens', () => {
  it('uses the DROP name and the restrained blue accent', () => {
    expect(product.name).toBe('DROP');
    expect(colors.bg).toBe('#09090B');
    expect(colors.primary).toBe('#1D4ED8');
  });
});
