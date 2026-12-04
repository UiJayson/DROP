import { colors, radii } from '@drop/ui-tokens';
import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

type GlowKind = 'card' | 'header';

/**
 * The raised surface. Flat surface1 with a 1px hairline.
 * The name stays from the Vanta study; the glow is gone on purpose.
 */
export function GlowSurface({
  children,
  kind = 'card',
  radius = radii.card,
  style,
  clip = true,
}: {
  children?: ReactNode;
  kind?: GlowKind;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  clip?: boolean;
}) {
  const header = kind === 'header';
  return (
    <View
      style={[
        styles.surface,
        header ? styles.header : styles.card,
        {
          overflow: clip ? 'hidden' : 'visible',
          borderTopLeftRadius: header ? 0 : radius,
          borderTopRightRadius: header ? 0 : radius,
          borderBottomLeftRadius: radius,
          borderBottomRightRadius: radius,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function GlowCard({
  children,
  style,
  contentStyle,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <GlowSurface kind="card" style={style}>
      <View style={[styles.cardPad, contentStyle]}>{children}</View>
    </GlowSurface>
  );
}

export function HeaderSheet({
  children,
  style,
  clip = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  clip?: boolean;
}) {
  return (
    <GlowSurface kind="header" radius={radii.sheet} style={style} clip={clip}>
      <View style={styles.headerPad}>{children}</View>
    </GlowSurface>
  );
}

const styles = StyleSheet.create({
  surface: {
    position: 'relative',
    backgroundColor: colors.surface1,
    borderColor: colors.separator,
  },
  card: {
    borderWidth: 1,
  },
  header: {
    borderBottomWidth: 1,
  },
  cardPad: {
    padding: 16,
  },
  headerPad: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
});
