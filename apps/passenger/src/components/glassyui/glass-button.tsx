import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { v2Color, v2Font, v2Radius } from '../../v2/tokens';
import { GlassSurface, type SurfaceElevation, type SurfacePreset } from './glass-surface';

export type GlassButtonProps = {
  label?: string;
  icon?: ReactNode;
  children?: ReactNode;
  active?: boolean;
  preset?: SurfacePreset;
  elevation?: SurfaceElevation;
  testID?: string;
  accessibilityLabel?: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Glass pill/button built on the app's GlassSurface primitive, with high-contrast ink active state. */
export function GlassButton({
  label,
  icon,
  children,
  active = false,
  preset = 'subtle',
  elevation = 'base',
  testID,
  accessibilityLabel,
  onPress,
  style,
}: GlassButtonProps) {
  const content = (
    <>
      {icon}
      {label ? (
        <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
      {children}
    </>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed, style]}
    >
      {active ? (
        <View style={[styles.surface, styles.surfaceActive]}>{content}</View>
      ) : (
        <GlassSurface preset={preset} elevation={elevation} style={styles.surface}>
          {content}
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: v2Radius.pill,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
  surface: {
    minHeight: 38,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: v2Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  surfaceActive: {
    backgroundColor: v2Color.ink,
    borderWidth: 1,
    borderColor: v2Color.ink,
  },
  label: {
    fontFamily: v2Font.medium,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18,
    color: v2Color.text,
  },
  labelActive: {
    color: v2Color.onInk,
  },
});
