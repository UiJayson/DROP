/**
 * Design v2 tokens. Production tokens in @drop/ui-tokens stay untouched.
 *
 * Font: one family, Plus Jakarta Sans. The reference UI is a quiet geometric
 * grotesque. Bricolage Grotesque (the live app) is a quirkier display face and
 * does not match that voice. Weights below are files of this one family.
 * fontWeight stays normal so the browser does not synthesize a second bold.
 */
export const v2Font = {
  family: 'Plus Jakarta Sans',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

/** Sampled from the references. Accent is the rideshare orange, not keke yellow. */
export const v2Color = {
  canvas: '#F2F2F3',
  bg: '#FFFFFF',
  ink: '#111111',
  text: '#1A1A1A',
  textSecondary: '#8D8D93',
  textTertiary: '#B0B0B5',
  fill: '#F6F6F7',
  fillStrong: '#EFEFF1',
  line: '#E7E7EA',
  accent: '#DE7E2B',
  accentSoft: '#FFF1E4',
  origin: '#E23A2F',
  route: '#111111',
  bannerStart: '#FFECE1',
  bannerEnd: '#FDFCCF',
  success: '#1E8E4E',
  danger: '#D92D20',
  onInk: '#FFFFFF',
  halo: 'rgba(80, 122, 196, 0.18)',
  shadow: 'rgba(17, 17, 17, 0.10)',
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
  xl: 28,
  pill: 999,
} as const;

/** Heights measured against the ZEOVA and rideshare frames, then held to 44pt targets. */
export const v2Size = {
  button: 56,
  input: 52,
  chip: 36,
  circle: 44,
  tab: 58,
  wheel: 40,
  sheet: 28,
} as const;

export const v2Type = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  title: { fontSize: 20, lineHeight: 26, letterSpacing: -0.3 },
  headline: { fontSize: 16, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 22, letterSpacing: 0 },
  label: { fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  price: { fontSize: 18, lineHeight: 24, letterSpacing: -0.3 },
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
