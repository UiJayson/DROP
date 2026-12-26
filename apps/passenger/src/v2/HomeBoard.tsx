import { Feather } from './Feather';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassSurface } from '../components/glassyui/glass-surface';
import { useAppPrefs } from '../web/preferences';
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
  const { palette, t } = useAppPrefs();
  const cards = [
    {
      id: 'ride' as const,
      testID: 'v2-ride-now',
      title: t('home.ride'),
      detail: t('home.rideSub'),
      art: rideArt,
    },
    {
      id: 'schedule' as const,
      testID: 'v2-schedule',
      title: t('home.schedule'),
      detail: t('home.scheduleSub'),
      art: scheduleArt,
    },
    {
      id: 'send' as const,
      testID: 'v2-send',
      title: t('home.send'),
      detail: t('home.sendSub'),
      art: sendArt,
    },
  ];
  return (
    <View style={styles.board}>
      <View style={styles.row}>
        {cards.map((card) => (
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
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.line },
              pressed && styles.pressed,
            ]}
          >
            <Image
              accessibilityIgnoresInvertColors
              source={card.art}
              style={styles.art}
              resizeMode="contain"
            />
            <Text style={[styles.title, { color: palette.text }]}>{card.title}</Text>
            <Text style={[styles.detail, { color: palette.textSecondary }]}>{card.detail}</Text>
          </Pressable>
        ))}
      </View>
      <GlassSurface preset="subtle" elevation="base" style={styles.where}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.whereTo')}
          testID="v2-where"
          onPress={() => dispatch({ type: 'openSearch' })}
          style={styles.whereMain}
        >
          <SearchIcon color={palette.textSecondary} />
          <Text style={fontStyle('body', 'regular', palette.textSecondary)}>
            {t('home.whereTo')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.later')}
          testID="v2-later"
          onPress={() => dispatch({ type: 'openSchedule' })}
          style={({ pressed }) => [styles.laterHit, pressed && styles.pressed]}
        >
          <View style={[styles.later, { backgroundColor: palette.fill, borderColor: palette.line }]}>
            <Feather name="calendar" size={15} color={palette.ink} />
            <Text style={fontStyle('label', 'medium', palette.text)}>{t('home.later')}</Text>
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
