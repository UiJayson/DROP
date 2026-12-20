/**
 * Unified passenger tokens. Rider/Admin token consolidation stays in Phase 5.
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
  canvas: '#F4F4F5',
  bg: '#FFFFFF',
  ink: '#0A0A0A',
  text: '#111111',
  textSecondary: '#5C5C63',
  textTertiary: '#8A8A90',
  fill: '#F4F4F5',
  fillStrong: '#E8E8EA',
  line: '#E4E4E7',
  accent: '#1D4ED8',
  accentSoft: '#E8F0FE',
  origin: '#0A0A0A',
  route: '#1D4ED8',
  bannerStart: '#F4F7FB',
  bannerEnd: '#FFFFFF',
  success: '#1E8E4E',
  danger: '#D92D20',
  onInk: '#FFFFFF',
  halo: 'rgba(29, 78, 216, 0.18)',
  shadow: 'rgba(10, 10, 10, 0.10)',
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
