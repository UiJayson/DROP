/**
 * DROP visual system from the Vanta Ride reference palette.
 * Warm accent is the primary action. Cool accent is for route and location only.
 * Gradient stops approximate the documented page gradient inside a 3-stop linear fill.
 */
export const colors = {
  bg: '#040405',
  surface1: '#0B0D11',
  surface2: '#11151B',
  surface3: '#181D25',
  elevated: '#181D25',
  separator: 'rgba(233,233,233,0.12)',
  gradTop: '#1A120C',
  gradMid: '#090C11',
  gradBottom: '#121821',
  gradSheetTop: '#181D25',
  gradSheetBottom: '#0B0D11',
  gradAccentTop: '#D3782F',
  gradAccentBottom: '#B96026',
  primary: '#D3782F',
  primaryPressed: '#B96026',
  onPrimary: '#040405',
  textPrimary: '#E9E9E9',
  textSecondary: '#9C9C9E',
  textTertiary: '#7F808A',
  /** Cool supporting accent. Route, location, and information only. */
  info: '#7795C8',
  disabled: '#5B5858',
  success: '#70DDA0',
  danger: '#FF756B',
  warning: '#D3782F',
} as const;

export type ColorToken = keyof typeof colors;

/** Light fallback recorded for a later accessibility setting. Not applied at MVP. */
export const lightColors = {
  bg: '#FFFFFF',
  surface: '#F4F5F7',
  textPrimary: '#111214',
  textSecondary: '#5F6368',
  primary: '#D3782F',
  onPrimary: '#101012',
} as const;

export const gradients = {
  screen: { top: colors.gradTop, mid: colors.gradMid, bottom: colors.gradBottom },
  sheet: { top: colors.gradSheetTop, bottom: colors.gradSheetBottom },
  accent: { top: colors.gradAccentTop, bottom: colors.gradAccentBottom },
} as const;
