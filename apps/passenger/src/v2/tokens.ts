/**
 * Unified passenger tokens. Web-first Phase 2 uses the owner palette
 * (#F8F9FA / #FFFFFF / #212529 / #ADB5BD) with Quick Smile structure.
 *
 * Font: one family, Inter. bolt.eu loads Inter as a variable face
 * (font-weight 100–900). DROP ships the 400/500/600/700 files already
 * used by the type scale. Every screen, heading, paragraph, button, nav
 * item, input and label resolves through v2Font and v2Type. fontWeight
 * stays normal so the browser does not synthesize a second bold.
 *
 * Accent: ONE swappable pair. Change `accent` and `accentTint` here only.
 */
export const v2Font = {
  family: 'Inter',
  light: 'Inter_300Light',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_500Medium',
  bold: 'Inter_600SemiBold',
} as const;

/**
 * Refined blue, used sparingly for focus, selection, and the primary orb.
 * Black and white stay the foundation.
 */
export const v2Accent = {
  accent: '#1F5EFF',
  accentTint: '#E8EFFF',
} as const;

export const v2Color = {
  canvas: '#F5F5F5',
  bg: '#FFFFFF',
  ink: '#101010',
  text: '#101010',
  textSecondary: '#5C5C5C',
  textTertiary: '#5C5C5C',
  fill: '#F5F5F5',
  fillStrong: '#E6E6E6',
  line: '#E6E6E6',
  lineStrong: '#E6E6E6',
  accent: v2Accent.accent,
  accentSoft: v2Accent.accentTint,
  origin: '#101010',
  route: v2Accent.accent,
  bannerStart: '#F5F5F5',
  bannerEnd: '#FFFFFF',
  success: '#2F6F4E',
  warning: '#8A6A2F',
  danger: '#9B3A32',
  onInk: '#FFFFFF',
  halo: 'rgba(31, 94, 255, 0.18)',
  shadow: 'rgba(33, 37, 41, 0.10)',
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
  sm: 11,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

/** Heights measured against the ZEOVA and rideshare frames, then held to 44pt targets. */
export const v2Size = {
  button: 55,
  input: 48,
  chip: 36,
  circle: 43,
  tab: 58,
  wheel: 30,
  sheet: 28,
} as const;

/**
 * Inter is a neo-grotesque with a tall x-height. Tracking stays slightly
 * tight at display sizes, matching bolt.eu’s -0.011em body tracking.
 */
export const v2Type = {
  display: { fontSize: 26, lineHeight: 32, letterSpacing: -0.5 },
  title: { fontSize: 24, lineHeight: 30, letterSpacing: -0.45 },
  headline: { fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 17, letterSpacing: 0 },
  price: { fontSize: 20, lineHeight: 24, letterSpacing: -0.35 },
  button: { fontSize: 15, lineHeight: 20, letterSpacing: 0 },
} as const;

export const v2Shadow = {
  card: {
    shadowColor: '#212529',
    shadowOffset: { width: 0, height: 11 },
    shadowOpacity: 0.045,
    shadowRadius: 30,
    elevation: 2,
  },
  sheet: {
    shadowColor: '#212529',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 8,
  },
  float: {
    shadowColor: '#212529',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
} as const;

export const v2Motion = {
  fastMs: 160,
  baseMs: 180,
  hoverLift: -2,
} as const;

export const v2Layout = {
  container: 1180,
  gutter: 32,
  gutterMobile: 20,
  bpTablet: 900,
  bpMobile: 620,
  bpNarrow: 370,
} as const;
