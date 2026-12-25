import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { GlassSurface } from '../components/glassyui/glass-surface';
import type { V2Api } from './api';
import { SearchIcon, fontStyle } from './chrome';
import { v2Color, v2Radius, v2Shadow } from './tokens';

const rideArt = require('../../assets/home/keke.webp');
const scheduleArt = require('../../assets/home/clock.webp');
const sendArt = require('../../assets/home/box.webp');

const CARDS = [
  {
    id: 'ride' as const,
    testID: 'v2-ride-now',
    title: 'Ride',
    detail: "Let's get moving",
    art: rideArt,
  },
  {
    id: 'schedule' as const,
    testID: 'v2-schedule',
    title: 'Schedule',
    detail: 'Book ahead',
    art: scheduleArt,
  },
  {
    id: 'send' as const,
    testID: 'v2-send',
    title: 'Send Items',
    detail: 'Send or receive',
    art: sendArt,
  },
];

export function HomeBoard({ dispatch }: Pick<V2Api, 'dispatch'>) {
  return (
    <View style={styles.board}>
      <View style={styles.row}>
        {CARDS.map((card) => (
          <Pressable
            key={card.id}
            accessibilityRole="button"
            accessibilityLabel={`${card.title}. ${card.detail}`}
            testID={card.testID}
            onPress={() => {
              if (card.id === 'ride') dispatch({ type: 'openSearch' });
              else if (card.id === 'schedule') dispatch({ type: 'openSchedule' });
              else dispatch({ type: 'sheet', sheet: 'services' });
            }}
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <Image
              accessibilityIgnoresInvertColors
              source={card.art}
              style={styles.art}
              resizeMode="contain"
            />
            <Text style={styles.title}>{card.title}</Text>
            <Text style={styles.detail}>{card.detail}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.where}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Where to?"
          testID="v2-where"
          onPress={() => dispatch({ type: 'openSearch' })}
          style={styles.whereMain}
        >
          <SearchIcon />
          <Text style={fontStyle('body', 'medium', v2Color.textSecondary)}>Where to?</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Later"
          testID="v2-later"
          onPress={() => dispatch({ type: 'openSchedule' })}
          style={({ pressed }) => [styles.laterHit, pressed && styles.pressed]}
        >
          <GlassSurface preset="subtle" elevation="none" style={styles.later}>
            <LaterIcon />
            <Text style={fontStyle('caption', 'semibold')}>Later</Text>
          </GlassSurface>
        </Pressable>
      </View>
    </View>
  );
}

function LaterIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Rect
        x={2}
        y={3.2}
        width={9.2}
        height={8.4}
        rx={1.6}
        stroke={v2Color.ink}
        strokeWidth={1.3}
        fill="none"
      />
      <Path d="M2 6.1 H11.2" stroke={v2Color.ink} strokeWidth={1.3} />
      <Path
        d="M5 2.2 V4.2 M8.2 2.2 V4.2"
        stroke={v2Color.ink}
        strokeWidth={1.3}
        strokeLinecap="round"
      />
      <Circle
        cx={11.4}
        cy={11.2}
        r={3.1}
        stroke={v2Color.ink}
        strokeWidth={1.3}
        fill={v2Color.bg}
      />
      <Path
        d="M11.4 9.7 V11.2 L12.5 11.9"
        stroke={v2Color.ink}
        strokeWidth={1.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  board: { gap: 10, marginTop: 2 },
  row: { flexDirection: 'row', gap: 8 },
  card: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    backgroundColor: v2Color.fill,
    borderRadius: v2Radius.lg,
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 4,
    ...v2Shadow.card,
  },
  art: { width: '100%', height: 56, marginBottom: 4 },
  title: { ...fontStyle('label', 'semibold'), textAlign: 'center' },
  detail: {
    ...fontStyle('caption', 'regular', v2Color.textSecondary),
    textAlign: 'center',
    marginTop: 2,
  },
  where: {
    minHeight: 52,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.fill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 6,
    gap: 8,
  },
  whereMain: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  laterHit: { borderRadius: v2Radius.pill },
  later: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: v2Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pressed: { opacity: 0.86 },
});
