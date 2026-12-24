/**
 * Unified passenger tokens. Web-first Phase 2 uses the owner palette
 * (#F8F9FA / #FFFFFF / #212529 / #ADB5BD) with Quick Smile structure.
 *
 * Font: one family, Bricolage Grotesque. Every screen, heading, paragraph,
 * button, nav item, input and label resolves through v2Font and v2Type.
 * Weights below are files of this one family. fontWeight stays normal so
 * the browser does not synthesize a second bold.
 *
 * Accent: ONE swappable pair. Change `accent` and `accentTint` here only.
 * Temporary neutral until the owner picks a rich primary colour.
 */
export const v2Font = {
  family: 'Bricolage Grotesque',
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
} as const;

/**
 * Temporary accent. Neutral slate so selection and focus stay visible
 * without inventing a brand colour. Swap both values in this object.
 */
export const v2Accent = {
  accent: '#5C6770',
  accentTint: '#EEF1F3',
} as const;

export const v2Color = {
  canvas: '#F8F9FA',
  bg: '#FFFFFF',
  ink: '#212529',
  text: '#212529',
  textSecondary: '#6C757D',
  textTertiary: '#ADB5BD',
  fill: '#F1F3F5',
  fillStrong: '#E9ECEF',
  line: '#DEE2E6',
  lineStrong: '#ADB5BD',
  accent: v2Accent.accent,
  accentSoft: v2Accent.accentTint,
  origin: '#212529',
  route: v2Accent.accent,
  bannerStart: '#F8F9FA',
  bannerEnd: '#FFFFFF',
  success: '#2F6F4E',
  warning: '#8A6A2F',
  danger: '#9B3A32',
  onInk: '#FFFFFF',
  halo: 'rgba(92, 103, 112, 0.18)',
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
 * Bricolage Grotesque is wider than a neo-grotesque, so tracking is tight
 * but a little gentler than Quick Smile’s Roobert values.
 */
export const v2Type = {
  display: { fontSize: 40, lineHeight: 42, letterSpacing: -1.6 },
  title: { fontSize: 22, lineHeight: 26, letterSpacing: -0.7 },
  headline: { fontSize: 18, lineHeight: 24, letterSpacing: -0.4 },
  body: { fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  price: { fontSize: 22, lineHeight: 26, letterSpacing: -0.6 },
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
