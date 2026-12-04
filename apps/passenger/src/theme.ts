import { colors } from '@drop/ui-tokens';

/**
 * Passenger screen aliases for the shared DROP tokens.
 * Sign-in and search still use `ref`. Home uses `vanta`.
 * Both point at the same palette so the apps do not drift.
 */
export const ref = {
  bg: colors.bg,
  card: colors.surface1,
  cardBorder: colors.separator,
  accent: colors.primary,
  accentPressed: colors.primaryPressed,
  accentSoft: colors.surface3,
  ink: colors.primary,
  inkPressed: colors.primaryPressed,
  textPrimary: colors.textPrimary,
  textSecondary: colors.textTertiary,
  textBody: colors.textSecondary,
  danger: colors.danger,
  dangerSoft: colors.surface3,
  fieldMap: '#101820',
  promo: colors.surface2,
  navBorder: colors.separator,
  onAccent: colors.onPrimary,
  onInk: colors.onPrimary,
  success: colors.success,
} as const;

export const vanta = {
  bg: colors.bg,
  card: colors.surface1,
  cardRaised: colors.surface2,
  panel: colors.surface2,
  text: colors.textPrimary,
  muted: colors.textSecondary,
  line: colors.separator,
  gold: colors.primary,
  onGold: colors.onPrimary,
  info: colors.info,
} as const;

export const refRadii = {
  card: 18,
  chip: 18,
  field: 999,
  button: 999,
  promo: 20,
  nav: 999,
} as const;
