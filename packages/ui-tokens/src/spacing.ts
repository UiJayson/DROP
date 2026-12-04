/** 4-point grid. `gutter` is the side margin on every screen. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  gutter: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const screenMargin = {
  min: 16,
  max: 20,
} as const;

/**
 * The only radii in the app.
 * chip: small tags and badges. control: inputs, keys, code cells.
 * card: cards, list groups, ride rows. sheet: bottom sheets. pill: buttons.
 */
export const radii = {
  chip: 10,
  control: 12,
  card: 16,
  sheet: 24,
  pill: 999,
} as const;

export const tapTarget = {
  minDp: 48,
  minPt: 44,
  /** Full-width primary buttons. */
  buttonDp: 52,
  riderPrimaryHeightDp: 56,
} as const;
