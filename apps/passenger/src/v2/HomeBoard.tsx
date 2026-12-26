import { Feather } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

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
      <GlassSurface preset="subtle" elevation="base" style={styles.where}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Where to?"
          testID="v2-where"
          onPress={() => dispatch({ type: 'openSearch' })}
          style={styles.whereMain}
        >
          <SearchIcon />
          <Text style={fontStyle('body', 'regular', v2Color.textSecondary)}>Where to?</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Later"
          testID="v2-later"
          onPress={() => dispatch({ type: 'openSchedule' })}
          style={({ pressed }) => [styles.laterHit, pressed && styles.pressed]}
        >
          <View style={styles.later}>
            <Feather name="calendar" size={15} color={v2Color.ink} />
            <Text style={fontStyle('label', 'medium')}>Later</Text>
          </View>
        </Pressable>
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { gap: 12, marginTop: 4 },
  row: { flexDirection: 'row', gap: 8 },
  card: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.fillStrong,
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 4,
  },
  art: { width: '100%', height: 76, marginBottom: 6 },
  title: { ...fontStyle('label', 'semibold'), textAlign: 'center' },
  detail: {
    ...fontStyle('caption', 'regular', v2Color.textSecondary),
    textAlign: 'center',
    marginTop: 2,
  },
  where: {
    minHeight: 56,
    borderRadius: v2Radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 6,
    gap: 8,
    backgroundColor: v2Color.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    ...v2Shadow.float,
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
    backgroundColor: v2Color.fill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
  },
  pressed: { opacity: 0.86 },
});
