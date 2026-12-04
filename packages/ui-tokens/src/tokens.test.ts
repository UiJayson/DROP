import { describe, expect, it } from 'vitest';

import { colors, lightColors } from './colors';
import { darkCssVariables } from './css';
import { radii, spacing, tapTarget } from './spacing';
import { fontFamily, typeScale } from './typography';

describe('design tokens', () => {
  it('uses the Vanta reference palette and the warm action accent', () => {
    expect(colors.bg).toBe('#040405');
    expect(colors.primary).toBe('#D3782F');
    expect(colors.onPrimary).toBe('#040405');
    expect(colors.info).toBe('#7795C8');
    expect(colors.surface1).toBe('#0B0D11');
    expect(colors.gradMid).toBe('#090C11');
    expect(colors.gradBottom).toBe('#121821');
    expect(colors.textPrimary).toBe('#E9E9E9');
    expect(colors.textSecondary).toBe('#9C9C9E');
    expect(colors.textTertiary).toBe('#7F808A');
    expect(colors.success).toBe('#70DDA0');
    expect(colors.danger).toBe('#FF756B');
  });

  it('keeps the light fallback for a later setting', () => {
    expect(lightColors.bg).toBe('#FFFFFF');
    expect(lightColors.surface).toBe('#F4F5F7');
    expect(lightColors.textPrimary).toBe('#111214');
    expect(lightColors.textSecondary).toBe('#5F6368');
    expect(lightColors.onPrimary).toBe('#101012');
  });

  it('matches the type scale, spacing grid, radii, and tap targets', () => {
    expect(fontFamily.display).toBe('Syne');
    expect(fontFamily.body).toBe('Plus Jakarta Sans');
    expect(typeScale.largeTitle).toEqual({
      fontSize: 34,
      lineHeight: 37,
      fontWeight: '800',
      letterSpacing: -1.5,
    });
    expect(typeScale.title).toEqual({
      fontSize: 28,
      lineHeight: 30,
      fontWeight: '800',
      letterSpacing: -1.3,
    });
    expect(typeScale.body.fontSize).toBe(17);
    expect(typeScale.footnote.fontSize).toBe(13);
    expect(typeScale.fare).toEqual({ fontSize: 36, lineHeight: 44, fontWeight: '700' });
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 24, 32, 48]);
    expect(radii.card).toBe(18);
    expect(radii.control).toBe(14);
    expect(radii.sheet).toBe(24);
    expect(tapTarget.minDp).toBe(48);
    expect(tapTarget.minPt).toBe(44);
    expect(tapTarget.riderPrimaryHeightDp).toBe(56);
  });

  it('exposes the dark colours as CSS variables', () => {
    const css = darkCssVariables();
    expect(css['--drop-bg']).toBe('#040405');
    expect(css['--drop-primary']).toBe('#D3782F');
    expect(css['--font-display']).toBe("'Syne', sans-serif");
    expect(css['--font-body']).toBe("'Plus Jakarta Sans', sans-serif");
  });
});
