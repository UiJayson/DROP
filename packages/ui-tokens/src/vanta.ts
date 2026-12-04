import { colors } from './colors';
import { radii } from './spacing';

/**
 * Legacy names from the Vanta Ride study. They now point at the one DROP
 * token set, so screens that still read `vanta.*` stay on the same canvas,
 * surfaces, and text colours as everything else. No glows, no second dark.
 */
export const vanta = {
  page: colors.bg,
  pageDeep: colors.bg,
  surface: colors.surface1,
  glow: colors.surface1,
  glowSoft: colors.surface1,
  headerGlow: colors.surface1,
  headerSoft: colors.surface1,
  pill: colors.surface2,
  pillTop: colors.surface2,
  text: colors.textPrimary,
  muted: colors.textSecondary,
  dim: colors.textTertiary,
  faint: colors.textTertiary,
  yellow: colors.primary,
  white: colors.textPrimary,
  metalMid: colors.textPrimary,
  metalEdge: colors.textPrimary,
  ink: colors.onPrimary,
  rim: colors.separator,
  rimTop: colors.separator,
  rimBottom: colors.separator,
  rimIcon: colors.separator,
  cardRadius: radii.card,
  sheetRadius: radii.sheet,
  icon: 44,
} as const;

export const surfaceGlow = {
  card: { cx: '50%', cy: '100%', inner: vanta.glow, mid: vanta.glowSoft, outer: vanta.surface },
  header: {
    cx: '32%',
    cy: '0%',
    inner: vanta.headerGlow,
    mid: vanta.headerSoft,
    outer: vanta.surface,
  },
} as const;

export const metalCta = [vanta.white, vanta.metalMid, vanta.metalEdge] as const;
export const pillFill = [vanta.pillTop, vanta.pill] as const;
