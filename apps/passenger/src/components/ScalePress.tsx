import { useReduceMotion } from '@drop/ui';
import { useRef, type ReactNode } from 'react';
import { Animated, Pressable, type StyleProp, type ViewStyle } from 'react-native';

/** Pressable with the reference press feel: scale to 0.97, spring back. */
export function ScalePress({
  children,
  onPress,
  style,
  accessibilityLabel,
  testID,
  disabled = false,
}: {
  children: ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  testID?: string;
  disabled?: boolean;
}) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  function animate(to: number) {
    if (reduce) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: to,
      speed: 40,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  }

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => animate(0.97)}
        onPressOut={() => animate(1)}
        style={style}
        testID={testID}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
