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
  gradAccentTop: '#3B82F6',
  gradAccentBottom: '#1D4ED8',
  /** Restrained blue accent. Large fills use accentFill. */
  primary: '#1D4ED8',
  primaryPressed: '#1E40AF',
  onPrimary: '#FFFFFF',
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
  primary: '#1D4ED8',
  onPrimary: '#FFFFFF',
} as const;

/**
 * Solid blue accent fill. Kept under the yellowMetallic export so existing
 * button fills keep working after the approved black, white, and blue shift.
 */
export const yellowMetallic = ['#1D4ED8', '#1D4ED8', '#1E40AF', '#1E3A8A'] as const;

/** Soft inner sheen on the blue fill. */
export const yellowSheen = ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)'] as const;

export const gradients = {
  screen: { top: colors.gradTop, mid: colors.gradMid, bottom: colors.gradBottom },
  sheet: { top: colors.gradSheetTop, bottom: colors.gradSheetBottom },
  accent: { top: colors.gradAccentTop, bottom: colors.gradAccentBottom },
  yellow: {
    colors: yellowMetallic,
    locations: [0, 0.38, 0.72, 1] as const,
  },
} as const;
