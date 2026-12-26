import { Feather } from '../../v2/Feather';
import { canonicalPickup, riderProfile, type EarningTrip } from '@drop/shared';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { V2Api } from '../../v2/api';
import { PrimaryButton, TabBar, fontStyle } from '../../v2/chrome';
import { dayChoices, fareLabel, formatClock, clockMinutes } from '../../v2/flow';
import { v2Color, v2Radius, v2Space } from '../../v2/tokens';
import { demoCancelledTrip, destinationOf, pickupOf } from '../mock/activity';
import { useAppPrefs } from '../preferences';
import { loadRatings, ratingError, saveRating } from './ratings';

type Row = EarningTrip & { status: 'completed' | 'cancelled' | 'upcoming' };

export function ActivityHub({ state, dispatch, bottom, places }: V2Api) {
  const { palette, t } = useAppPrefs();
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [openId, setOpenId] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setRatings(loadRatings());
        setPhase('ready');
      } catch {
        setPhase('error');
      }
    }, 180);
    return () => clearTimeout(timer);
  }, []);

  const rows = useMemo(() => {
    const past: Row[] = state.past.map((trip) => ({ ...trip, status: 'completed' }));
    return [...past, { ...demoCancelledTrip, status: 'cancelled' as const }];
  }, [state.past]);

  const upcoming = state.schedule.active
    ? {
        id: 'upcoming',
        route: `${canonicalPickup.area} → ${places.find((place) => place.id === state.placeId)?.name ?? 'Destination'}`,
        fareKobo: state.offerKobo,
        when: `${dayChoices()[state.schedule.dayIndex] ?? 'Today'} · ${formatClock(clockMinutes(state.schedule.hour, state.schedule.minute, state.schedule.period))}`,
        status: 'upcoming' as const,
      }
    : null;

  const selected =
    openId === 'upcoming' ? upcoming : (rows.find((row) => row.id === openId) ?? null);

  function rebook(route: string) {
    const name = destinationOf(route);
    const place = places.find((item) => item.name === name);
    dispatch({ type: 'openSearch' });
    dispatch({ type: 'search', query: place?.name ?? name });
  }

  function help() {
    try {
      sessionStorage.setItem('drop.account.open', 'support');
    } catch {
      // Ignore storage failures and still open Account.
    }
    dispatch({ type: 'tab', tab: 'account' });
  }

  return (
    <View
      pointerEvents="auto"
      style={[styles.page, { backgroundColor: palette.bg }]}
      testID="v2-screen-trips"
    >
      <View style={styles.body}>
        {selected ? (
          <Detail
            trip={selected}
            rating={ratings[selected.id] ?? 0}
            onBack={() => setOpenId(null)}
            onRebook={() => rebook(selected.route)}
            onHelp={help}
            onRate={(stars) => setRatings(saveRating(selected.id, stars))}
            onNotice={(message) => dispatch({ type: 'notice', message })}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.scroll} testID="v2-activity-home">
            <Text style={fontStyle('title', 'medium', palette.text)}>{t('activity.title')}</Text>
            {phase === 'loading' ? (
              <Text style={fontStyle('body', 'light', palette.textSecondary)} testID="v2-activity-loading">
                {t('activity.loading')}
              </Text>
            ) : null}
            {phase === 'error' ? (
              <View
                style={[styles.card, { borderColor: palette.line }]}
                testID="v2-activity-error"
              >
                <Text style={fontStyle('body', 'medium', palette.text)}>Could not load activity</Text>
                <PrimaryButton
                  label="Try again"
                  testID="v2-activity-retry"
                  onPress={() => setPhase('ready')}
                />
              </View>
            ) : null}
            {phase === 'ready' && upcoming ? (
              <View
                style={[
                  styles.group,
                  { backgroundColor: palette.surface, borderColor: palette.line },
                ]}
              >
                <Text style={[styles.section, { color: palette.textSecondary }]}>
                  {t('activity.upcoming')}
                </Text>
                <TripRow trip={upcoming} onPress={() => setOpenId(upcoming.id)} />
              </View>
            ) : null}
            {phase === 'ready' ? (
              <View
                style={[
                  styles.group,
                  { backgroundColor: palette.surface, borderColor: palette.line },
                ]}
              >
                <Text style={[styles.section, { color: palette.textSecondary }]}>
                  {t('activity.past')}
                </Text>
                {rows.length === 0 ? (
                  <Text
                    style={fontStyle('body', 'light', palette.textSecondary)}
                    testID="v2-activity-empty"
                  >
                    {t('activity.empty')}
                  </Text>
                ) : (
                  rows.map((trip, index) => (
                    <TripRow
                      key={trip.id}
                      trip={trip}
                      last={index === rows.length - 1}
                      onPress={() => setOpenId(trip.id)}
                      onRebook={trip.status === 'completed' ? () => rebook(trip.route) : undefined}
                    />
                  ))
                )}
              </View>
            ) : null}
          </ScrollView>
        )}
      </View>
      <TabBar tab="trips" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
    </View>
  );
}

function TripRow({
  trip,
  onPress,
  onRebook,
  last,
}: {
  trip: Row;
  onPress: () => void;
  onRebook?: () => void;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      <Pressable
        accessibilityRole="button"
        testID={`v2-trip-${trip.id}`}
        onPress={onPress}
        style={styles.rowMain}
      >
        <View style={styles.icon}>
          <Feather name="navigation" size={18} color={v2Color.ink} />
        </View>
        <View style={styles.grow}>
          <Text style={fontStyle('body', 'semibold')}>{destinationOf(trip.route)}</Text>
          <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
            {trip.when} · {trip.status}
          </Text>
        </View>
        <Text style={fontStyle('body', 'semibold')}>
          {trip.status === 'cancelled' ? '₦0' : fareLabel(trip.fareKobo)}
        </Text>
      </Pressable>
      {onRebook ? (
        <Pressable
          accessibilityRole="button"
          testID={`v2-rebook-${trip.id}`}
          onPress={onRebook}
          style={styles.rebook}
        >
          <Text style={fontStyle('caption', 'semibold', v2Color.accent)}>Rebook</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Detail({
  trip,
  rating,
  onBack,
  onRebook,
  onHelp,
  onRate,
  onNotice,
}: {
  trip: Row;
  rating: number;
  onBack: () => void;
  onRebook: () => void;
  onHelp: () => void;
  onRate: (stars: number) => void;
  onNotice: (message: string) => void;
}) {
  const [stars, setStars] = useState(rating);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState(false);
  return (
    <View style={styles.grow} testID="v2-trip-detail">
      <View style={styles.subHead}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          testID="v2-back"
          onPress={onBack}
          style={styles.back}
        >
          <Feather name="chevron-left" size={22} color={v2Color.ink} />
        </Pressable>
        <Text style={fontStyle('title', 'semibold')}>Trip details</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>Route summary</Text>
          <Text style={fontStyle('body', 'medium')}>
            {pickupOf(trip.route)} → {destinationOf(trip.route)}
          </Text>
        </View>
        <Line label="Pickup" value={pickupOf(trip.route)} />
        <Line label="Dropoff" value={destinationOf(trip.route)} />
        <Line label="When" value={trip.when} />
        <Line label="Status" value={trip.status} />
        <Line
          label="Rider"
          value={`${riderProfile.name} · ${riderProfile.colour} keke ${riderProfile.plate}`}
        />
        <Line
          label="Fare"
          value={trip.status === 'cancelled' ? '₦0 · cancelled' : fareLabel(trip.fareKobo)}
        />
        <Line label="Payment" value="Cash" />
        {trip.status === 'completed' ? (
          <PrimaryButton label="Rebook" testID="v2-rebook" onPress={onRebook} />
        ) : null}
        <PrimaryButton
          label="Get receipt"
          testID="v2-receipt"
          onPress={() => setReceipt(true)}
        />
        {receipt ? (
          <Text style={styles.lead} testID="v2-receipt-note">
            Receipt summary ready above.
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          testID="v2-trip-help"
          onPress={onHelp}
          style={styles.help}
        >
          <Text style={fontStyle('body', 'semibold')}>Get help</Text>
        </Pressable>
        {trip.status === 'completed' ? (
          <View style={styles.card}>
            <Text style={fontStyle('body', 'semibold')}>Rate this trip</Text>
            <View style={styles.stars}>
              {[1, 2, 3, 4, 5].map((value) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  testID={`v2-activity-star-${value}`}
                  onPress={() => setStars(value)}
                  style={styles.star}
                >
                  <Text
                    style={fontStyle(
                      'body',
                      'semibold',
                      value <= stars ? v2Color.accent : v2Color.textTertiary,
                    )}
                  >
                    {value}
                  </Text>
                </Pressable>
              ))}
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <PrimaryButton
              label="Save rating"
              testID="v2-activity-rate"
              onPress={() => {
                const next = ratingError(stars);
                setError(next);
                if (next) return;
                onRate(stars);
                onNotice('Rating saved.');
              }}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>{label}</Text>
      <Text style={fontStyle('body', 'medium')}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: v2Color.bg },
  body: { flex: 1, minHeight: 0 },
  grow: { flex: 1 },
  scroll: { paddingHorizontal: v2Space.lg, paddingTop: 8, paddingBottom: 96, gap: 12 },
  demo: { ...fontStyle('caption', 'regular', v2Color.textSecondary) },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary) },
  section: {
    ...fontStyle('caption', 'semibold', v2Color.textSecondary),
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  group: {
    borderRadius: v2Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    overflow: 'hidden',
    backgroundColor: v2Color.bg,
  },
  row: { paddingHorizontal: 12, paddingVertical: 8 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: v2Color.line },
  rowMain: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rebook: { minHeight: 44, alignSelf: 'flex-end', justifyContent: 'center' },
  subHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 4 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    borderRadius: v2Radius.md,
    padding: 12,
    gap: 6,
  },
  line: {
    gap: 2,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
  },
  help: { minHeight: 44, justifyContent: 'center' },
  stars: { flexDirection: 'row', gap: 8 },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  error: { ...fontStyle('caption', 'semibold', v2Color.danger) },
});
