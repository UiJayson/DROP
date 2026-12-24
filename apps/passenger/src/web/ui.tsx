import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontStyle } from '../v2/chrome';
import { v2Color, v2Radius, v2Shadow, v2Space } from '../v2/tokens';

export function WebCard({
  children,
  testID,
  selected = false,
}: {
  children: ReactNode;
  testID?: string;
  selected?: boolean;
}) {
  return (
    <View testID={testID} style={[styles.card, selected && styles.cardOn]}>
      {children}
    </View>
  );
}

export function WebPill({
  label,
  onPress,
  testID,
  selected = false,
  tone = 'default',
}: {
  label: string;
  onPress: () => void;
  testID: string;
  selected?: boolean;
  tone?: 'default' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      onPress={onPress}
      style={(state) => [
        styles.pill,
        selected && styles.pillOn,
        tone === 'danger' && styles.pillDanger,
        'hovered' in state &&
        state.hovered &&
        !state.pressed &&
        !(
          typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
        )
          ? styles.lift
          : null,
        state.pressed && styles.pressed,
      ]}
    >
      <Text
        style={fontStyle(
          'label',
          'semibold',
          selected ? v2Color.onInk : tone === 'danger' ? v2Color.danger : v2Color.text,
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function WebFieldLabel({ children }: { children: string }) {
  return <Text style={styles.fieldLabel}>{children}</Text>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.lg,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: v2Space.md,
    gap: 8,
  },
  cardOn: {
    borderColor: v2Color.accent,
    backgroundColor: v2Color.accentSoft,
  },
  pill: {
    minHeight: 43,
    paddingHorizontal: 16,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    backgroundColor: v2Color.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillOn: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
  pillDanger: { borderColor: v2Color.danger },
  lift: { transform: [{ translateY: -1 }] },
  pressed: { opacity: 0.86 },
  fieldLabel: {
    ...fontStyle('caption', 'semibold', v2Color.textSecondary),
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
});

export const webUiShadow = v2Shadow.card;
