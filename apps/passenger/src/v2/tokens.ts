import { brand } from '@drop/ui-tokens';

/**
 * Unified passenger tokens. Colour values come from the shared brand set.
 *
 * Font: one family, Bricolage Grotesque — the same voice as the live app, so
 * the prototype and production read as one product. Every screen, heading,
 * paragraph, button, nav item, input and label resolves through v2Font and
 * v2Type; no screen sets its own family. Weights below are files of this one
 * family. fontWeight stays normal so the browser does not synthesize a
 * second bold.
 */
export const v2Font = {
  family: 'Bricolage Grotesque',
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
} as const;

/**
 * Owner-approved passenger direction: black and white, with blue as a
 * restrained supporting accent. High contrast for outdoor reading.
 */
export const v2Color = {
  canvas: brand.canvas,
  bg: brand.bg,
  ink: brand.ink,
  text: brand.text,
  textSecondary: brand.textSecondary,
  textTertiary: brand.textTertiary,
  fill: brand.fill,
  fillStrong: brand.fillStrong,
  line: brand.line,
  accent: brand.accent,
  accentSoft: brand.accentSoft,
  origin: brand.origin,
  route: brand.route,
  bannerStart: '#F4F7FB',
  bannerEnd: '#FFFFFF',
  success: brand.success,
  danger: brand.danger,
  onInk: brand.onInk,
  halo: brand.halo,
  shadow: brand.shadow,
} as const;

/** 4pt grid. Page inset is 20, tightened to 16 under 360 in the shell. */
export const v2Space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const v2Radius = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 32,
  pill: 999,
} as const;

/** Heights measured against the ZEOVA and rideshare frames, then held to 44pt targets. */
export const v2Size = {
  button: 56,
  input: 52,
  chip: 36,
  circle: 40,
  tab: 58,
  wheel: 30,
  sheet: 28,
} as const;

/** One scale for Bricolage Grotesque: its wider cut needs gentler tracking
 * than a neutral grotesque, and a touch more leading at reading sizes. */
export const v2Type = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.4 },
  title: { fontSize: 20, lineHeight: 26, letterSpacing: -0.15 },
  headline: { fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontSize: 15, lineHeight: 23, letterSpacing: 0 },
  label: { fontSize: 13, lineHeight: 19, letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 17, letterSpacing: 0.1 },
  price: { fontSize: 18, lineHeight: 24, letterSpacing: -0.15 },
  button: { fontSize: 16, lineHeight: 20, letterSpacing: 0 },
} as const;

export const v2Shadow = {
  card: {
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 3,
  },
  sheet: {
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 8,
  },
  float: {
    shadowColor: '#111111',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;
