import { colors, radii, spacing, tapTarget } from '@drop/ui-tokens';
import { Feather } from '@expo/vector-icons';
import { Children, isValidElement, useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { tapHaptic } from './haptics';
import { KekeGlyph } from './keke';
import { useReduceMotion } from './shell';
import { typeStyle } from './theme';

/** Small uppercase-free label above a group. Sentence case, secondary colour. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

/** One raised surface holding rows, split by hairlines. */
export function ListGroup({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.group}>
      {rows.map((row, index) => (
        <View key={row.key ?? index}>
          {index > 0 ? <View style={styles.rule} /> : null}
          {row}
        </View>
      ))}
    </View>
  );
}

/** A list row: label, optional detail, optional value, chevron when it navigates. */
export function ListRow({
  label,
  detail,
  value,
  onPress,
  testID,
  tone = 'default',
  chevron = true,
  accessibilityLabel,
}: {
  label: string;
  detail?: string;
  value?: string;
  onPress?: () => void;
  testID?: string;
  tone?: 'default' | 'danger';
  chevron?: boolean;
  accessibilityLabel?: string;
}) {
  const body = (
    <>
      <View style={styles.rowCopy}>
        <Text style={[styles.rowLabel, tone === 'danger' && styles.danger]} numberOfLines={2}>
          {label}
        </Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {onPress && chevron ? (
        <Feather name="chevron-right" size={18} color={colors.textTertiary} />
      ) : null}
    </>
  );
  if (!onPress) {
    return (
      <View style={styles.row} testID={testID}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (detail ? `${label}. ${detail}` : label)}
      onPress={() => {
        void tapHaptic('light');
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={testID}
    >
      {body}
    </Pressable>
  );
}

/** Two or more equal choices in one track. The selected one lifts. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  accent = false,
}: {
  options: { value: T; label: string; testID?: string; accessibilityLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Yellow selected segment. Use only where the choice is the main decision. */
  accent?: boolean;
}) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="tab"
            accessibilityLabel={option.accessibilityLabel ?? option.label}
            accessibilityState={{ selected: on }}
            onPress={() => {
              void tapHaptic('selection');
              onChange(option.value);
            }}
            style={[styles.segment, on && (accent ? styles.segmentAccent : styles.segmentOn)]}
            testID={option.testID}
          >
            <Text style={[styles.segmentText, on && accent && styles.segmentTextAccent]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Ride option row: keke glyph, name, meta, price. Uber product-selector shape. */
export function RideOptionRow({
  name,
  kind,
  meta,
  price,
  selected,
  onPress,
  testID,
}: {
  name: string;
  kind?: string;
  meta: string;
  price: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}${kind ? `, ${kind}` : ''}. ${meta}. ${price}`}
      accessibilityState={{ selected }}
      onPress={() => {
        void tapHaptic('selection');
        onPress();
      }}
      style={[styles.option, selected && styles.optionOn]}
      testID={testID}
    >
      <View style={styles.optionArt}>
        <KekeGlyph size={22} color={selected ? colors.primary : colors.textSecondary} />
      </View>
      <View style={styles.rowCopy}>
        <Text style={styles.optionName} numberOfLines={1}>
          {name}
          {kind ? <Text style={styles.optionKind}>{`  ${kind}`}</Text> : null}
        </Text>
        <Text style={styles.rowDetail} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <Text style={styles.optionPrice}>{price}</Text>
    </Pressable>
  );
}

/** Thin indeterminate bar for "working on it" states. Static when motion is reduced. */
export function ProgressLine() {
  const reduce = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) {
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: 1,
        duration: 1400,
        easing: Easing.bezier(0.77, 0, 0.175, 1),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduce, x]);
  return (
    <View style={styles.progress} accessibilityRole="progressbar">
      <Animated.View
        style={[
          styles.progressBar,
          reduce
            ? { width: '40%' }
            : {
                transform: [
                  { translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-160, 420] }) },
                ],
              },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  group: {
    backgroundColor: colors.surface1,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.separator,
    overflow: 'hidden',
  },
  rule: {
    height: 1,
    backgroundColor: colors.separator,
    marginLeft: spacing.md,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  pressed: {
    backgroundColor: colors.surface2,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
  },
  rowDetail: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  rowValue: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
    fontVariant: ['tabular-nums'],
  },
  danger: {
    color: colors.danger,
  },
  track: {
    flexDirection: 'row',
    backgroundColor: colors.surface1,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.separator,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: tapTarget.minPt - 4,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  segmentOn: {
    backgroundColor: colors.surface3,
  },
  segmentAccent: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    color: colors.textPrimary,
    ...typeStyle('button'),
  },
  segmentTextAccent: {
    color: colors.onPrimary,
  },
  option: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  optionOn: {
    backgroundColor: colors.surface1,
    borderColor: colors.primary,
  },
  optionArt: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionName: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
  },
  optionKind: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  optionPrice: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
    fontVariant: ['tabular-nums'],
  },
  progress: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.surface2,
    overflow: 'hidden',
  },
  progressBar: {
    width: 160,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
});
