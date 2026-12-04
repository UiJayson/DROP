/** Dark theme from docs/03-user-flows-ui.md. The apps stay dark at MVP. */
export const colors = {
  /** The one canvas. Every screen sits on this, flat. */
  bg: '#09090B',
  /** Raised level: sheets, cards, list groups, the tab bar. */
  surface1: '#141416',
  /** Controls on a surface: inputs, secondary buttons, chips, keypad keys. */
  surface2: '#1E1E21',
  /** Pressed or selected neutral. */
  surface3: '#2A2A2E',
  elevated: '#2A2A2E',
  /** 1px hairlines between rows and around raised surfaces. */
  separator: '#26262A',
  /** Legacy gradient stops. Kept flat so no screen can drift to another dark. */
  gradTop: '#09090B',
  gradMid: '#09090B',
  gradBottom: '#09090B',
  gradSheetTop: '#141416',
  gradSheetBottom: '#141416',
  gradAccentTop: '#FFE07A',
  gradAccentBottom: '#E09600',
  /** Brighter solid for small dots and text. Large fills use yellowMetallic. */
  primary: '#FFE14A',
  primaryPressed: '#E0B000',
  onPrimary: '#101012',
  textPrimary: '#F5F5F7',
  textSecondary: '#A9A9B2',
  textTertiary: '#80808A',
  disabled: '#5E5E66',
  success: '#70DDA0',
  danger: '#FF756B',
  warning: '#FF9F0A',
} as const;

export type ColorToken = keyof typeof colors;

/** Light fallback recorded for a later accessibility setting. Not applied at MVP. */
export const lightColors = {
  bg: '#FFFFFF',
  surface: '#F4F5F7',
  textPrimary: '#111214',
  textSecondary: '#5F6368',
  primary: '#FFE14A',
  onPrimary: '#101012',
} as const;

/**
 * Glossy keke yellow. A rich gold highlight, a warm middle, and an amber base.
 * The top stop stays luminous without going cream-white. Text on these fills
 * stays #101012 so it meets WCAG AA.
 */
export const yellowMetallic = ['#FFE07A', '#F5C42E', '#E8A800', '#E09600'] as const;

/** Soft inner sheen. Kept lighter than the gold, not a white cap. */
export const yellowSheen = ['rgba(255,255,255,0.36)', 'rgba(255,255,255,0)'] as const;

export const gradients = {
  screen: { top: colors.gradTop, mid: colors.gradMid, bottom: colors.gradBottom },
  sheet: { top: colors.gradSheetTop, bottom: colors.gradSheetBottom },
  accent: { top: colors.gradAccentTop, bottom: colors.gradAccentBottom },
  yellow: {
    colors: yellowMetallic,
    locations: [0, 0.38, 0.72, 1] as const,
  },
} as const;
