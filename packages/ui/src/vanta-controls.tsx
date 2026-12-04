import { colors, radii, spacing, tapTarget, vanta } from '@drop/ui-tokens';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRef, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { tapHaptic } from './haptics';
import { typeStyle } from './theme';
import { YellowFill } from './yellow';
import { useReduceMotion } from './shell';
import { useVantaFont } from './vanta-font';

function usePressScale() {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  function to(value: number) {
    if (reduce) {
      scale.setValue(value);
      return;
    }
    Animated.timing(scale, {
      toValue: value,
      duration: 160,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }

  return { scale, to };
}

export function IconCircleButton({
  label,
  icon,
  onPress,
  testID,
  rotate = 0,
  tone = 'metal',
}: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
  testID?: string;
  rotate?: number;
  tone?: 'metal' | 'ink';
}) {
  const { scale, to } = usePressScale();
  const glyph = (
    <View style={rotate ? { transform: [{ rotate: `${rotate}deg` }] } : undefined}>
      <Feather name={icon} size={18} color={vanta.text} />
    </View>
  );
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        testID={testID}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        onPress={() => {
          void tapHaptic('light');
          onPress();
        }}
        style={styles.circleHit}
      >
        <View style={[styles.circle, tone === 'ink' && styles.circleInk]}>{glyph}</View>
      </Pressable>
    </Animated.View>
  );
}

export function Pill({
  label,
  tone = 'muted',
}: {
  label: string;
  tone?: 'muted' | 'solid' | 'yellow';
}) {
  if (tone === 'yellow') {
    return (
      <View style={[styles.pill, { backgroundColor: vanta.yellow }]}>
        <Text style={[styles.pillText, { color: vanta.ink }]}>{label}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.pill, tone === 'solid' ? styles.pillSolid : styles.pillMuted]}>
      <Text style={[styles.pillText, { color: tone === 'solid' ? vanta.text : vanta.muted }]}>
        {label}
      </Text>
    </View>
  );
}

export function MetalButton({
  label,
  onPress,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  const { scale, to } = usePressScale();
  return (
    <Animated.View style={[{ transform: [{ scale }] }, styles.metalWrap]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        testID={testID}
        onPressIn={() => to(0.97)}
        onPressOut={() => to(1)}
        onPress={() => {
          void tapHaptic('medium');
          onPress();
        }}
      >
        <View style={[styles.metal, disabled && styles.disabled]}>
          <Text style={styles.metalText}>{label}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export type VantaTab = 'home' | 'ride' | 'safety' | 'account';

export function FloatingTabBar({
  active,
  accent = 'yellow',
  onChange,
}: {
  active: VantaTab;
  accent?: 'yellow' | 'white';
  onChange: (tab: VantaTab) => void;
}) {
  const tabs: { id: VantaTab; icon: keyof typeof Feather.glyphMap; label: string }[] = [
    { id: 'home', icon: 'home', label: 'Home' },
    { id: 'ride', icon: 'navigation', label: 'Ride' },
    { id: 'safety', icon: 'shield', label: 'Safety' },
    { id: 'account', icon: 'user', label: 'You' },
  ];
  return (
    <View style={styles.tabWrap} pointerEvents="box-none">
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(9,9,11,0)', 'rgba(9,9,11,0.96)']}
        style={styles.tabFade}
      />
      <View style={styles.tabPill}>
        <View style={styles.tabRow}>
          {tabs.map((tab) => {
            const selected = tab.id === active;
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="button"
                accessibilityLabel={tab.label}
                accessibilityState={{ selected }}
                onPress={() => onChange(tab.id)}
                style={[styles.tabItem, !selected && styles.tabIdle]}
                testID={`tab-${tab.id}`}
              >
                {selected && accent === 'yellow' ? (
                  <YellowFill style={StyleSheet.absoluteFill} />
                ) : null}
                {selected && accent !== 'yellow' ? (
                  <View style={[StyleSheet.absoluteFill, styles.tabOnNeutral]} />
                ) : null}
                <Feather
                  name={tab.icon}
                  size={18}
                  color={selected ? (accent === 'yellow' ? vanta.ink : vanta.text) : vanta.muted}
                  style={styles.tabFront}
                />
                {selected ? (
                  <Text
                    style={[
                      styles.tabLabel,
                      styles.tabFront,
                      accent !== 'yellow' && { color: vanta.text },
                    ]}
                  >
                    {tab.label}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function DatePillStrip({
  days,
  selected,
  onSelect,
}: {
  days: { id: string; label: string; date: string }[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.dates}>
      {days.map((day) => {
        const on = day.id === selected;
        return (
          <Pressable
            key={day.id}
            accessibilityRole="button"
            accessibilityLabel={`${day.label} ${day.date}`}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(day.id)}
            style={[styles.datePill, on ? styles.dateOn : styles.dateOff]}
          >
            <Text style={[styles.dateLabel, { color: on ? vanta.ink : vanta.muted }]}>
              {day.label}
            </Text>
            <Text style={[styles.dateNum, { color: on ? vanta.ink : vanta.text }]}>{day.date}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function VantaText({
  children,
  role = 'body',
  style,
}: {
  children: ReactNode;
  role?: 'display' | 'title' | 'body' | 'muted' | 'time' | 'label';
  style?: StyleProp<TextStyle>;
}) {
  const font = useVantaFont();
  const face =
    role === 'time'
      ? font.mono
      : role === 'display'
        ? font.bold
        : role === 'title'
          ? font.semibold
          : role === 'label'
            ? font.medium
            : font.regular;
  return <Text style={[roles[role], { fontFamily: face }, style]}>{children}</Text>;
}

const roles = StyleSheet.create({
  display: { color: vanta.text, ...typeStyle('display') },
  title: { color: vanta.text, ...typeStyle('title') },
  time: { color: vanta.white, ...typeStyle('timer') },
  body: { color: vanta.text, ...typeStyle('body') },
  muted: { color: vanta.muted, ...typeStyle('caption') },
  label: { color: vanta.text, ...typeStyle('label') },
});

const styles = StyleSheet.create({
  circleHit: {
    width: vanta.icon,
    height: vanta.icon,
  },
  circle: {
    width: vanta.icon,
    height: vanta.icon,
    borderRadius: vanta.icon / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface1,
    borderWidth: 1,
    borderColor: colors.separator,
  },
  circleInk: {
    backgroundColor: colors.bg,
    borderColor: colors.bg,
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    alignSelf: 'flex-start',
  },
  pillMuted: {
    backgroundColor: colors.surface2,
  },
  pillSolid: {
    backgroundColor: colors.surface3,
  },
  pillText: {
    ...typeStyle('label'),
  },
  metalWrap: {
    alignSelf: 'stretch',
  },
  metal: {
    minHeight: tapTarget.buttonDp,
    borderRadius: radii.pill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.textPrimary,
  },
  metalText: {
    color: colors.onPrimary,
    ...typeStyle('button'),
  },
  disabled: {
    opacity: 0.5,
  },
  tabWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    paddingBottom: spacing.md,
  },
  tabFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 96,
  },
  tabPill: {
    borderRadius: radii.pill,
    backgroundColor: colors.surface1,
    borderWidth: 1,
    borderColor: colors.separator,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xxs,
    gap: spacing.xxs,
  },
  tabItem: {
    minHeight: tapTarget.minPt,
    borderRadius: radii.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
  },
  tabIdle: {
    width: 52,
    paddingHorizontal: 0,
  },
  tabOnNeutral: {
    backgroundColor: colors.surface3,
  },
  tabFront: {
    zIndex: 1,
  },
  tabLabel: {
    color: colors.onPrimary,
    ...typeStyle('label'),
  },
  dates: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  datePill: {
    width: 64,
    height: 72,
    borderRadius: radii.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateOn: {
    backgroundColor: colors.textPrimary,
  },
  dateOff: {
    backgroundColor: colors.surface1,
    borderWidth: 1,
    borderColor: colors.separator,
  },
  dateLabel: {
    ...typeStyle('caption'),
  },
  dateNum: {
    ...typeStyle('title'),
  },
});
