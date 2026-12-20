import { describe, expect, it } from 'vitest';

import { brand } from './brand';
import { colors, lightColors, yellowMetallic, yellowSheen } from './colors';
import { metalCta, surfaceGlow, vanta } from './vanta';
import { darkCssVariables } from './css';
import { radii, spacing, tapTarget } from './spacing';
import { fontFace, fontFallback, typeScale } from './typography';

describe('design tokens', () => {
  it('uses the dark base and restrained blue accent', () => {
    expect(colors.bg).toBe('#09090B');
    expect(colors.primary).toBe('#1D4ED8');
    expect(colors.onPrimary).toBe('#FFFFFF');
    expect(colors.gradAccentTop).toBe('#3B82F6');
    expect(colors.gradAccentBottom).toBe('#1D4ED8');
    expect(colors.textPrimary).toBe('#F5F5F7');
    expect(colors.textSecondary).toBe('#A9A9B2');
    expect(colors.success).toBe('#70DDA0');
    expect(colors.danger).toBe('#FF756B');
    expect(colors.warning).toBe('#FF9F0A');
    expect(colors.primary).not.toBe('#FFE14A');
    expect(colors.primary).not.toBe('#DE7E2B');
    expect(brand.accent).toBe('#1D4ED8');
    expect(brand.ink).toBe('#0A0A0A');
    expect(brand.bg).toBe('#FFFFFF');
    expect(brand.accent).not.toBe('#DE7E2B');
    expect(brand.accent).not.toBe('#FFE14A');
  });

  it('keeps one flat canvas and three distinct surface levels', () => {
    expect([colors.gradTop, colors.gradMid, colors.gradBottom]).toEqual([
      colors.bg,
      colors.bg,
      colors.bg,
    ]);
    const levels = [colors.bg, colors.surface1, colors.surface2, colors.surface3];
    expect(new Set(levels).size).toBe(4);
  });

  it('keeps the light fallback for a later setting', () => {
    expect(lightColors.bg).toBe('#FFFFFF');
    expect(lightColors.surface).toBe('#F4F5F7');
    expect(lightColors.textPrimary).toBe('#111214');
    expect(lightColors.textSecondary).toBe('#5F6368');
    expect(lightColors.primary).toBe('#1D4ED8');
    expect(lightColors.onPrimary).toBe('#FFFFFF');
    expect(yellowMetallic[0]).toBe('#1D4ED8');
    expect(yellowSheen[0]).toBe('rgba(255,255,255,0.18)');
  });

  it('matches the type scale, spacing grid, radii, and tap targets', () => {
    expect(typeScale.display).toMatchObject({
      fontSize: 32,
      lineHeight: 36,
      fontWeight: '700',
      letterSpacing: -0.5,
      family: 'text',
    });
    expect(typeScale.title).toMatchObject({ fontSize: 24, lineHeight: 30, fontWeight: '600' });
    expect(typeScale.headline).toMatchObject({ fontSize: 17, lineHeight: 22, fontWeight: '600' });
    expect(typeScale.body).toMatchObject({ fontSize: 16, lineHeight: 22, fontWeight: '400' });
    expect(typeScale.label).toMatchObject({ fontSize: 14, lineHeight: 18, fontWeight: '500' });
    expect(typeScale.caption).toMatchObject({ fontSize: 13, lineHeight: 18, fontWeight: '400' });
    expect(typeScale.button).toMatchObject({ fontSize: 16, lineHeight: 20, fontWeight: '600' });
    expect(typeScale.fare.family).toBe('text');
    expect(typeScale.fare.tabular).toBe(true);
    expect(typeScale.digits.family).toBe('mono');
    expect(typeScale.timer.family).toBe('mono');
    expect(fontFace.regular).toBe('BricolageGrotesque_400Regular');
    expect(fontFace.bold).toBe('BricolageGrotesque_700Bold');
    expect(fontFace.mono).toBe('GeistMono_500Medium');
    expect(fontFallback).toContain('sans-serif');
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 20, 24, 32, 48]);
    expect(Object.values(radii)).toEqual([10, 12, 16, 24, 999]);
    expect(tapTarget.buttonDp).toBe(52);
    expect(tapTarget.minDp).toBe(48);
    expect(tapTarget.minPt).toBe(44);
    expect(tapTarget.riderPrimaryHeightDp).toBe(56);
  });

  it('points the legacy Vanta names at the one token set', () => {
    expect(vanta.page).toBe(colors.bg);
    expect(vanta.surface).toBe(colors.surface1);
    expect(vanta.pill).toBe(colors.surface2);
    expect(vanta.yellow).toBe(colors.primary);
    expect(vanta.cardRadius).toBe(radii.card);
    expect(vanta.sheetRadius).toBe(radii.sheet);
    expect(surfaceGlow.card.inner).toBe(surfaceGlow.card.outer);
    expect(new Set(metalCta).size).toBe(1);
  });

  it('exposes the dark colours as CSS variables', () => {
    const css = darkCssVariables();
    expect(css['--drop-bg']).toBe('#09090B');
    expect(css['--drop-primary']).toBe('#1D4ED8');
  });
});
