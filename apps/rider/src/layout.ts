import { typeStyle } from '@drop/ui';
import { colors, radii, spacing, tapTarget } from '@drop/ui-tokens';
import { StyleSheet } from 'react-native';

export const layout = StyleSheet.create({
  fill: { flex: 1 },
  pad: {
    paddingHorizontal: spacing.gutter,
    gap: spacing.md,
  },
  wordmark: {
    color: colors.primary,
    ...typeStyle('title'),
  },
  display: { color: colors.textPrimary, ...typeStyle('display') },
  title: { color: colors.textPrimary, ...typeStyle('title') },
  headline: { color: colors.textPrimary, ...typeStyle('headline') },
  body: { color: colors.textPrimary, ...typeStyle('body') },
  secondary: { color: colors.textSecondary, ...typeStyle('body') },
  label: { color: colors.textSecondary, ...typeStyle('label') },
  footnote: { color: colors.textTertiary, ...typeStyle('caption') },
  fare: {
    color: colors.textPrimary,
    ...typeStyle('fare'),
  },
  bigFare: {
    color: colors.textPrimary,
    ...typeStyle('fare'),
    fontSize: 48,
    lineHeight: 52,
  },
  timer: {
    color: colors.textPrimary,
    ...typeStyle('timer'),
  },
  card: {
    backgroundColor: colors.surface1,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.separator,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  grow: { flex: 1 },
  divider: {
    height: 1,
    backgroundColor: colors.separator,
  },
  /** Bottom sheet over a map. */
  sheet: {
    marginTop: -radii.sheet,
    backgroundColor: colors.surface1,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.separator,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  /** Footer with the screen's actions, pinned to the bottom. */
  footer: {
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  seat: {
    flex: 1,
    minHeight: tapTarget.minPt,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  seatOn: { backgroundColor: colors.surface3 },
  seatText: { color: colors.textPrimary, ...typeStyle('headline') },
  seatTextOn: { color: colors.textPrimary },
  online: {
    alignSelf: 'stretch',
    minHeight: tapTarget.riderPrimaryHeightDp,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    overflow: 'hidden',
  },
  onlineOn: {},
  onlineOff: { backgroundColor: colors.surface2 },
  onlineLabelOn: { color: colors.onPrimary, ...typeStyle('headline') },
  onlineLabelOff: { color: colors.textPrimary, ...typeStyle('headline') },
  center: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.gutter,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },
  /** Moment screens: copy at the top, actions pinned at the bottom. */
  moment: {
    flex: 1,
    paddingHorizontal: spacing.gutter,
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  momentCopy: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
  },
  momentActions: {
    gap: spacing.xs,
  },
});
