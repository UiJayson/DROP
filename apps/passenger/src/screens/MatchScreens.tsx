import {
  dropoffMinutes,
  etaMinutes,
  formatNaira,
  nairaToKobo,
  pickup,
  placeById,
  radiusSearchLabel,
  type PrototypeOffer,
} from '@drop/shared';
import {
  Button,
  DemoBridge,
  Enter,
  FeatureChip,
  FloatingTabBar,
  GlowCard,
  HeaderSheet,
  IconCircleButton,
  InitialAvatar,
  KekeArt,
  KekeGlyph,
  ProgressLine,
  YellowStar,
  Notice,
  Pill,
  RideOfferCard,
  RouteTimeline,
  Screen,
  typeStyle,
  type VantaTab,
} from '@drop/ui';
import { colors, spacing, vanta } from '@drop/ui-tokens';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBooking } from '../booking';
import { useDemoShell } from '../demo/shell';
import { selectedOffer, visibleOffers } from '../flow';
import { layout } from '../layout';
import { usePassenger } from '../passenger-context';

export function MatchScreen() {
  const { state } = usePassenger();
  if (state.route === 'noOffers') {
    return <NoOffers />;
  }
  if (state.route === 'offer') {
    return <OfferSelected />;
  }
  return <Searching />;
}

function useSecondsLeft(iso: string | null): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!iso) {
      return undefined;
    }
    const tick = () => {
      setLeft(Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 1000)));
    };
    const start = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, [iso]);
  if (!iso) {
    return null;
  }
  return left;
}

function useNowMs(): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const start = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, []);
  return now;
}

function clock(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  return `${mins}:${String(seconds % 60).padStart(2, '0')}`;
}

function Searching() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const now = useNowMs();
  const liveOffers = booking.offers
    .filter((offer) => offer.status === 'open' && (now === 0 || Date.parse(offer.expiresAt) > now))
    .map((offer) => ({
      id: offer.id,
      name: offer.name,
      rating: offer.rating,
      rides: offer.rides,
      plate: offer.plate,
      colour: offer.colour,
      etaMin: etaMinutes(offer.etaS),
      dropoffMin: dropoffMinutes(offer.seats),
      seats: offer.seats,
      amountKobo: offer.amountKobo,
      kind: offer.kind,
    }));
  const offers =
    booking.enabled && state.route === 'offers'
      ? liveOffers
      : state.route === 'offers'
        ? visibleOffers(state)
        : [];
  const left = useSecondsLeft(booking.enabled ? booking.expiresAt : null);
  useEffect(() => {
    if (booking.enabled && state.route === 'searching' && left === 0) {
      dispatch({ type: 'noOffers' });
    }
  }, [booking.enabled, dispatch, left, state.route]);
  const viewing = booking.enabled
    ? booking.recipientCount === 0
      ? 'Looking for Kekes near your pickup.'
      : `${booking.recipientCount} ${booking.recipientCount === 1 ? 'rider has' : 'riders have'} your request.`
    : state.autoAccept
      ? `Looking for the first rider at ${formatNaira(state.offerKobo)}`
      : '5 riders are viewing your request';

  const place = state.placeId ? placeById(state.placeId) : undefined;

  const demo = useDemoShell();

  function leaveMatch() {
    demo?.close();
    if (!booking.enabled) {
      dispatch({ type: 'cancel' });
      return;
    }
    void booking.cancel().then(() => dispatch({ type: 'cancel' }));
  }

  function onTab(tab: VantaTab) {
    if (tab === 'home') {
      leaveMatch();
      return;
    }
    if (tab === 'ride') {
      return;
    }
    if (demo && tab === 'safety') {
      demo.open('safety');
      return;
    }
    if (demo && tab === 'account') {
      demo.open('account');
      return;
    }
    if (tab === 'safety' || tab === 'account') {
      leaveMatch();
    }
  }

  return (
    <Screen testID={state.route === 'offers' ? 'screen-offers' : 'screen-searching'} tone="vanta">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120, gap: spacing.sm }}
        keyboardShouldPersistTaps="handled"
      >
        <HeaderSheet style={{ paddingTop: Math.max(insets.top, 8) }}>
          <View style={styles.headerRow}>
            <IconCircleButton
              label="Back"
              icon="arrow-left"
              onPress={leaveMatch}
              testID="match-back"
            />
            <Text accessibilityRole="header" style={styles.headerTitle}>
              {state.route === 'searching' ? 'Finding riders' : 'Rider offers'}
            </Text>
            <View style={styles.headerSpacer} />
          </View>
          <Text style={styles.headerMeta} accessibilityLiveRegion="polite">
            {state.route === 'searching'
              ? `${left == null ? '1:00' : clock(left)} · ${formatNaira(state.offerKobo)} cash`
              : `${offers.length} ${offers.length === 1 ? 'offer' : 'offers'}${left == null ? '' : ` · ${clock(left)}`}`}
          </Text>
          <Text style={styles.headerSub}>
            {state.route === 'searching'
              ? `${viewing} ${radiusSearchLabel(booking.enabled ? booking.radiusM : null)}`
              : `To ${place?.name ?? 'your drop-off'} · cash, fare locked when you accept`}
          </Text>
          {state.route === 'searching' ? (
            <View style={styles.progress}>
              <ProgressLine />
            </View>
          ) : null}
        </HeaderSheet>
        <View style={styles.list}>
          {state.route === 'offers'
            ? offers.map((offer, index) => (
                <Enter key={offer.id} delay={index * 40}>
                  <OfferCard offer={offer} offers={offers} />
                </Enter>
              ))
            : null}
          {!booking.enabled && offers.length === 0 ? (
            <Button
              label="No riders yet"
              variant="secondary"
              onPress={() => dispatch({ type: 'noOffers' })}
              testID="no-offers"
            />
          ) : null}
          {booking.error ? <Notice message={booking.error} /> : null}
          <Button
            label="Cancel"
            variant="danger"
            onPress={() => {
              if (!booking.enabled) {
                dispatch({ type: 'cancel' });
                return;
              }
              void booking.cancel().then(() => dispatch({ type: 'cancel' }));
            }}
            testID="cancel-search"
          />
        </View>
      </ScrollView>
      <FloatingTabBar active="ride" accent="white" onChange={onTab} />
    </Screen>
  );
}

function offerTag(offer: PrototypeOffer, offers: PrototypeOffer[]): string {
  const cheapest = Math.min(...offers.map((item) => item.amountKobo));
  const closest = Math.min(...offers.map((item) => item.etaMin));
  if (offer.amountKobo === cheapest) {
    return 'Cheapest';
  }
  if (offer.etaMin === closest) {
    return 'Closest';
  }
  if (offer.seats > 0) {
    return 'Shared';
  }
  return offer.kind === 'counter' ? 'Counter' : 'Your price';
}

function OfferCard({ offer, offers }: { offer: PrototypeOffer; offers: PrototypeOffer[] }) {
  const { dispatch } = usePassenger();
  return (
    <RideOfferCard
      name={offer.name}
      rating={offer.rating}
      rides={offer.rides}
      tag={offerTag(offer, offers)}
      etaLabel={`${offer.etaMin} min`}
      spanLabel={offer.seats > 0 ? `${offer.dropoffMin} min` : 'Direct'}
      price={formatNaira(offer.amountKobo)}
      acceptLabel="Accept"
      onAccept={() => dispatch({ type: 'chooseOffer', id: offer.id })}
      onDecline={() => dispatch({ type: 'declineOffer', id: offer.id })}
      acceptTestID={`choose-${offer.id}`}
      declineTestID={`decline-${offer.id}`}
    />
  );
}

function NoOffers() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const [notifyNote, setNotifyNote] = useState(false);
  function raise(naira: 100 | 200) {
    if (!booking.enabled) {
      dispatch({ type: 'raise', naira });
      return;
    }
    void booking.raise(state.offerKobo + nairaToKobo(naira)).then((ok) => {
      if (ok) {
        dispatch({ type: 'raise', naira });
      }
    });
  }
  function leave() {
    if (!booking.enabled) {
      dispatch({ type: 'cancel' });
      return;
    }
    void booking.cancel().then(() => dispatch({ type: 'cancel' }));
  }
  return (
    <Screen testID="screen-no-offers">
      <View
        style={[
          layout.moment,
          {
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <View style={layout.momentCopy}>
          <Text accessibilityRole="header" style={layout.display}>
            No riders yet
          </Text>
          <Text style={layout.secondary}>
            Your offer is still {formatNaira(state.offerKobo)}. A higher fare reaches Kekes further
            out. Or we can tell you when someone is free.
          </Text>
        </View>
        <View style={layout.momentActions}>
          <Button label="Raise by ₦100" onPress={() => raise(100)} testID="raise-100" />
          <Button
            label="Raise by ₦200"
            variant="secondary"
            onPress={() => raise(200)}
            testID="raise-200"
          />
          <Button
            label="Keep waiting"
            variant="secondary"
            onPress={() => {
              if (!booking.enabled) {
                dispatch({ type: 'keepWaiting' });
                return;
              }
              void booking.keepWaiting().then((ok) => {
                if (ok) {
                  dispatch({ type: 'keepWaiting' });
                }
              });
            }}
            testID="keep-waiting"
          />
          <Button
            label="Notify me"
            variant="ghost"
            onPress={() => {
              if (booking.enabled) {
                dispatch({ type: 'notify' });
                setNotifyNote(true);
                return;
              }
              setNotifyNote(true);
            }}
            testID="notify-from-search"
          />
          {notifyNote ? (
            <Notice
              message={
                booking.enabled
                  ? 'We will notify you when a rider is nearby.'
                  : 'Demo only. No push notification is sent. Raise your fare or keep waiting.'
              }
            />
          ) : null}
          {booking.error ? <Notice message={booking.error} /> : null}
          <Button label="Cancel" variant="danger" onPress={leave} testID="cancel-no-offers" />
        </View>
      </View>
    </Screen>
  );
}

function OfferSelected() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const demo = useDemoShell();
  const live = booking.offers.find((item) => item.id === state.offerId);
  const offer = live
    ? {
        id: live.id,
        name: live.name,
        rating: live.rating,
        rides: live.rides,
        plate: live.plate,
        colour: live.colour,
        etaMin: etaMinutes(live.etaS),
        dropoffMin: dropoffMinutes(live.seats),
        seats: live.seats,
        amountKobo: live.amountKobo,
        kind: live.kind,
      }
    : selectedOffer(state);
  if (!offer) {
    return (
      <DemoBridge
        label="Back to offers"
        onPress={() => dispatch({ type: 'back' })}
        testID="missing-offer"
      />
    );
  }
  const place = state.placeId ? placeById(state.placeId) : undefined;

  function confirm() {
    if (!booking.enabled || !state.offerId) {
      dispatch({ type: 'confirmOffer' });
      return;
    }
    void booking.select(state.offerId).then((ok) => {
      if (ok) {
        dispatch({ type: 'confirmOffer' });
      }
    });
  }

  function onTab(tab: VantaTab) {
    if (tab === 'home') {
      demo?.close();
      if (!booking.enabled) {
        dispatch({ type: 'cancel' });
        return;
      }
      void booking.cancel().then(() => dispatch({ type: 'cancel' }));
      return;
    }
    if (demo && tab === 'safety') {
      demo.open('safety');
      return;
    }
    if (demo && tab === 'account') {
      demo.open('account');
      return;
    }
    if (tab === 'ride') {
      dispatch({ type: 'back' });
    }
  }

  return (
    <Screen testID="screen-offer" tone="vanta">
      <HeaderSheet clip={false} style={{ paddingTop: Math.max(insets.top, 8) }}>
        <View style={styles.headerRow}>
          <IconCircleButton
            label="Back"
            icon="arrow-left"
            onPress={() => dispatch({ type: 'back' })}
            testID="offer-back"
          />
          <Text accessibilityRole="header" style={styles.headerTitle}>
            Rider details
          </Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.riderBlock}>
          <View style={styles.riderRow}>
            <InitialAvatar letter={offer.name.slice(0, 1)} size={52} />
            <View style={styles.riderCopy}>
              <Text style={styles.riderName}>{offer.name}</Text>
              <View style={styles.riderMeta}>
                <YellowStar />
                <Text style={styles.headerSub}>{offer.rating.toFixed(1)}</Text>
                <KekeGlyph size={13} color={vanta.muted} />
                <Text style={styles.headerSub}>{offer.rides.toLocaleString('en-NG')} trips</Text>
              </View>
              {offer.seats > 0 ? (
                <Pill label={`Carrying ${offer.seats}`} tone="solid" />
              ) : booking.enabled ? (
                <Pill label="Verified" tone="solid" />
              ) : (
                <Pill label="Demo rider" tone="solid" />
              )}
            </View>
          </View>
          <View style={styles.kekeBleed} pointerEvents="none">
            <KekeArt width={132} />
          </View>
        </View>
      </HeaderSheet>
      <ScrollView
        contentContainerStyle={{ paddingTop: spacing.sm, paddingBottom: 150, gap: spacing.sm }}
      >
        <View style={styles.list}>
          <RouteTimeline
            pickupTime={`${offer.etaMin} min`}
            pickupName="23rd Road"
            pickupStation="Festac Town"
            pickupAddress={state.landmark || pickup.note}
            dropoffTime="End"
            dropoffName={place?.name ?? 'Destination'}
            dropoffStation="Drop-off"
            dropoffAddress={place?.detail ?? 'Chosen on the previous step'}
          >
            <FeatureChip icon="clock" label={`${offer.etaMin} min`} />
            <FeatureChip icon="user" label={offer.seats > 0 ? 'Shared' : 'Solo Drop'} />
            <FeatureChip icon="tag" label={offer.plate} />
            <FeatureChip icon="credit-card" label="Cash" />
          </RouteTimeline>
          <GlowCard>
            <View style={styles.fareRow}>
              <View style={styles.grow}>
                <Text style={styles.fareLabel}>Agreed fare</Text>
                <Text style={styles.fareHint}>
                  {state.forOther && state.riderFor.trim()
                    ? `For ${state.riderFor.trim()}`
                    : 'Locked if you confirm'}
                </Text>
              </View>
              <Text style={styles.fareValue}>{formatNaira(offer.amountKobo)}</Text>
            </View>
            <View style={styles.rule} />
            <View style={styles.fareRow}>
              <View style={styles.grow}>
                <Text style={styles.fareLabel}>Payment</Text>
                <Text style={styles.fareHint}>{offer.colour} Keke · pay the rider</Text>
              </View>
              <Text style={styles.cash}>Cash</Text>
            </View>
          </GlowCard>
          {booking.error ? <Notice message={booking.error} /> : null}
          <Button
            label="Confirm rider"
            disabled={booking.busy}
            onPress={confirm}
            testID="confirm-rider"
          />
        </View>
      </ScrollView>
      <FloatingTabBar active="ride" accent="white" onChange={onTab} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  headerSpacer: {
    width: vanta.icon,
    height: vanta.icon,
  },
  headerTitle: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
    flex: 1,
    textAlign: 'center',
  },
  headerMeta: {
    color: colors.textPrimary,
    ...typeStyle('title'),
    fontVariant: ['tabular-nums'],
    marginTop: spacing.md,
  },
  headerSub: {
    color: colors.textSecondary,
    ...typeStyle('label'),
    marginTop: spacing.xxs,
  },
  progress: {
    marginTop: spacing.md,
  },
  list: {
    paddingHorizontal: spacing.gutter,
    gap: spacing.sm,
  },
  riderBlock: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: spacing.sm,
  },
  riderRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  riderCopy: { flex: 1, gap: spacing.xxs },
  riderMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  kekeBleed: {
    marginRight: -spacing.md,
    marginBottom: -spacing.xs,
  },
  grow: { flex: 1, gap: 2 },
  riderName: {
    color: colors.textPrimary,
    ...typeStyle('title'),
  },
  chips: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rule: {
    height: 1,
    backgroundColor: colors.separator,
    marginVertical: spacing.sm,
  },
  fareLabel: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
  },
  fareHint: {
    color: colors.textSecondary,
    ...typeStyle('label'),
  },
  fareValue: {
    color: colors.textPrimary,
    ...typeStyle('title'),
    fontVariant: ['tabular-nums'],
  },
  cash: {
    color: colors.textPrimary,
    ...typeStyle('headline'),
  },
});
