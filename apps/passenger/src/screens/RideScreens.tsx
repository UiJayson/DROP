import { BOARDING_PIN, formatNaira, pickup, placeById, ratingTags } from '@drop/shared';
import {
  Button,
  DemoBridge,
  InitialAvatar,
  Notice,
  PinDigits,
  Screen,
  Sheet,
  Stars,
  StatusPill,
  tapHaptic,
  typeStyle,
} from '@drop/ui';
import { colors, radii, spacing, tapTarget } from '@drop/ui-tokens';
import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBooking } from '../booking';
import { selectedOffer } from '../flow';
import { layout } from '../layout';
import { usePassenger } from '../passenger-context';
import { RideMap } from '../map/RideMap';
import { LivePassengerTrip } from './LiveTripScreen';

function rideEnds(placeId: string | null) {
  const place = placeId ? placeById(placeId) : undefined;
  return {
    pickup: { lat: pickup.lat, lng: pickup.lng, label: pickup.title },
    dropoff: place ? { lat: place.lat, lng: place.lng, label: place.name } : null,
  };
}

export function RideScreen() {
  const { state } = usePassenger();
  const booking = useBooking();
  if (booking.enabled && booking.chosen) {
    return <LivePassengerTrip />;
  }
  if (state.route === 'trip') {
    return <Trip />;
  }
  if (state.route === 'cash') {
    return <Cash />;
  }
  if (state.route === 'rate') {
    return <Rate />;
  }
  return <Arriving />;
}

function Arriving() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const prototype = selectedOffer(state);
  const chosen = booking.chosen?.offer;
  const offer = chosen
    ? {
        name: chosen.name,
        rating: chosen.rating,
        rides: chosen.rides,
        plate: chosen.plate,
        colour: chosen.colour,
        etaMin: Math.max(1, Math.round(chosen.etaS / 60)),
        seats: chosen.seats,
        amountKobo: booking.chosen?.agreedFareKobo ?? chosen.amountKobo,
      }
    : prototype;
  const pin = booking.enabled ? (booking.chosen?.pin ?? null) : BOARDING_PIN;
  const [tool, setTool] = useState<'call' | 'share' | 'report' | null>(null);
  const [etaLeft, setEtaLeft] = useState(offer?.etaMin ?? 3);
  useEffect(() => {
    if (booking.enabled) {
      return undefined;
    }
    const timer = setInterval(() => setEtaLeft((value) => (value <= 1 ? 1 : value - 1)), 4000);
    return () => clearInterval(timer);
  }, [booking.enabled]);

  return (
    <Screen testID="screen-arriving">
      <View style={layout.mapSlot}>
        <RideMap {...rideEnds(state.placeId)} />
      </View>
      <Sheet style={{ maxHeight: '62%', paddingBottom: Math.max(insets.bottom, spacing.md) }}>
        <ScrollView contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
          <View style={layout.grabber} />
          <StatusPill
            tone="yellow"
            label={
              offer ? `Arriving · ${booking.enabled ? offer.etaMin : etaLeft} min` : 'Arriving'
            }
          />
          <View style={styles.riderRow}>
            <InitialAvatar letter={(offer?.name ?? 'R').slice(0, 1)} size={48} />
            <View style={layout.grow}>
              <Text style={layout.headline}>{offer?.name ?? 'Your rider'}</Text>
              <Text style={layout.label}>
                {offer
                  ? booking.enabled
                    ? `${offer.rating.toFixed(2)} · ${offer.rides.toLocaleString('en-NG')} rides`
                    : `Demo rider · ${offer.rating.toFixed(2)} · ${offer.rides.toLocaleString('en-NG')} rides`
                  : ''}
              </Text>
            </View>
            <View style={styles.end}>
              <Text style={layout.plate}>{offer ? offer.plate : 'Check the plate'}</Text>
              <Text style={layout.label}>{offer ? `${offer.colour} Keke` : ''}</Text>
            </View>
          </View>
          {offer && offer.seats > 0 ? (
            <StatusPill tone="orange" label={`Carrying ${offer.seats} passengers`} />
          ) : null}
          <View style={layout.divider} />
          <View style={layout.row}>
            <Text style={layout.label}>Agreed fare · cash</Text>
            <Text style={styles.fareInline}>{offer ? formatNaira(offer.amountKobo) : ''}</Text>
          </View>
          <View style={[layout.pinHero, styles.pinBlock]}>
            <Text style={layout.footnote}>
              {booking.enabled ? 'Boarding PIN' : 'Demo PIN'} · tell {offer?.name ?? 'the rider'}
            </Text>
            <PinDigits value={pin ?? ''} />
            <Text style={layout.footnote}>Check the plate, then tell them this PIN.</Text>
          </View>
          <View style={layout.actions}>
            <TripTool
              icon="phone"
              label="Call"
              onPress={() => setTool('call')}
              testID="call-rider"
            />
            <TripTool
              icon="share-2"
              label="Share"
              onPress={() => setTool('share')}
              testID="share-trip"
            />
            <TripTool
              icon="flag"
              label="Report"
              onPress={() => setTool('report')}
              testID="report"
            />
          </View>
          {tool === 'call' ? (
            <Notice
              message={
                booking.enabled
                  ? 'Calling the rider. The number stays masked.'
                  : 'Call is not available in the demo. No call was placed.'
              }
            />
          ) : null}
          {tool === 'share' ? (
            <Notice
              message={
                booking.enabled
                  ? 'Share link ready with name, plate, and ETA.'
                  : 'Share is not available in the demo. No link was created.'
              }
            />
          ) : null}
          {tool === 'report' ? (
            <Notice
              message={
                booking.enabled
                  ? 'Report sent to DROP support. Your trip stays open.'
                  : 'Report is not available in the demo. Nothing was sent.'
              }
            />
          ) : null}
          <DemoBridge
            label="Prototype · rider entered the PIN"
            onPress={() => dispatch({ type: 'demoBoarded' })}
            testID="demo-boarded"
          />
          <Button
            label="Cancel trip"
            variant="ghost"
            onPress={() => {
              if (!booking.enabled) {
                dispatch({ type: 'cancel' });
                return;
              }
              void booking.cancel().then(() => dispatch({ type: 'cancel' }));
            }}
            testID="cancel-arriving"
          />
        </ScrollView>
      </Sheet>
    </Screen>
  );
}

function Trip() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const offer = selectedOffer(state);
  const [leftM, setLeftM] = useState(2400);
  useEffect(() => {
    if (booking.enabled) {
      return undefined;
    }
    const timer = setInterval(() => {
      setLeftM((value) => {
        if (value <= 400) {
          dispatch({ type: 'demoArrived' });
          return value;
        }
        return value - 400;
      });
    }, 1200);
    return () => clearInterval(timer);
  }, [booking.enabled, dispatch]);
  return (
    <Screen testID="screen-trip">
      <View style={layout.mapSlot}>
        <RideMap {...rideEnds(state.placeId)} />
      </View>
      <View
        style={[
          layout.sheet,
          { paddingBottom: Math.max(insets.bottom, spacing.md), gap: spacing.sm },
        ]}
      >
        <View style={layout.grabber} />
        <StatusPill tone="green" label="On trip" />
        <Text accessibilityRole="header" style={layout.title}>
          Heading to {offer ? 'the drop-off' : 'Alaba'}
        </Text>
        <Text style={layout.secondary}>
          {booking.enabled
            ? 'Location updated 5 seconds ago.'
            : `Moving · ${(leftM / 1000).toFixed(1)} km left`}
        </Text>
        <View style={layout.divider} />
        <View style={layout.row}>
          <Text style={layout.label}>Agreed fare · cash</Text>
          <Text style={styles.fareInline}>{offer ? formatNaira(offer.amountKobo) : ''}</Text>
        </View>
        <Text style={layout.label}>
          {offer?.name} · {offer?.plate}. The fare is locked.
        </Text>
        <DemoBridge
          label="Prototype · you have arrived"
          onPress={() => dispatch({ type: 'demoArrived' })}
          testID="demo-arrived"
        />
      </View>
    </Screen>
  );
}

function Cash() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const offer = selectedOffer(state);
  const amount = offer ? formatNaira(offer.amountKobo) : '';
  return (
    <Screen testID="screen-cash">
      <View
        style={[
          layout.moment,
          { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        <View style={layout.momentCopy}>
          <Text style={layout.label}>Pay the rider in cash</Text>
          <Text accessibilityRole="header" style={styles.bigFare}>
            {amount}
          </Text>
          <Text style={layout.secondary}>
            {booking.enabled
              ? `Hand ${amount} to ${offer?.name ?? 'your rider'}. They confirm it on their phone. The fare cannot change.`
              : `Demo payment. This is not a real charge. You would hand ${amount} cash to ${offer?.name ?? 'your rider'}.`}
          </Text>
        </View>
        <View style={layout.momentActions}>
          <DemoBridge
            label="Prototype · rider confirmed the cash"
            onPress={() => dispatch({ type: 'demoPaid' })}
            testID="demo-paid"
          />
          <Button
            label="Didn’t pay / dispute"
            variant="danger"
            onPress={() => dispatch({ type: 'dispute' })}
            testID="dispute"
          />
        </View>
      </View>
    </Screen>
  );
}

function Rate() {
  const { state, dispatch } = usePassenger();
  const booking = useBooking();
  const insets = useSafeAreaInsets();
  const offer = selectedOffer(state);
  const demo = !booking.enabled;
  const notice =
    state.notice && demo ? 'Demo: marked as not paid. Nothing was sent to a rider.' : state.notice;
  return (
    <Screen testID="screen-rate">
      <ScrollView
        contentContainerStyle={[
          layout.moment,
          {
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            flexGrow: 1,
          },
        ]}
      >
        <View style={layout.momentCopy}>
          {notice ? <Notice message={notice} /> : null}
          <Text
            style={[layout.headline, { color: state.dispute ? colors.warning : colors.success }]}
          >
            {state.dispute
              ? demo
                ? 'Demo: payment flagged'
                : 'Payment flagged'
              : demo
                ? 'Demo cash recorded'
                : 'Paid'}
          </Text>
          <Text accessibilityRole="header" style={layout.display}>
            Rate {offer?.name ?? 'your rider'}
          </Text>
          <Stars value={state.stars} onChange={(stars) => dispatch({ type: 'setStars', stars })} />
          <View style={[layout.actions, { flexWrap: 'wrap' }]}>
            {ratingTags.map((tag) => {
              const on = state.tags.includes(tag);
              return (
                <Pressable
                  key={tag}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={tag}
                  onPress={() => dispatch({ type: 'toggleTag', tag })}
                  style={[layout.tag, on && layout.tagOn]}
                  testID={`tag-${tag.toLowerCase()}`}
                >
                  <Text style={[layout.headline, on && { color: colors.onPrimary }]}>{tag}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={layout.momentActions}>
          <Button
            label="Done"
            disabled={state.stars === 0}
            onPress={() => dispatch({ type: 'finish' })}
            testID="done-rate"
          />
          <Button
            label="Skip"
            variant="ghost"
            onPress={() => dispatch({ type: 'finish' })}
            testID="skip-rate"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

function TripTool({
  icon,
  label,
  onPress,
  testID,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        void tapHaptic('light');
        onPress();
      }}
      style={({ pressed }) => [styles.tool, pressed && styles.toolPressed]}
      testID={testID}
    >
      <Feather name={icon} size={18} color={colors.textPrimary} />
      <Text style={styles.toolLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  riderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  end: {
    alignItems: 'flex-end',
  },
  fareInline: {
    color: colors.textPrimary,
    ...typeStyle('title'),
    fontVariant: ['tabular-nums'],
  },
  bigFare: {
    color: colors.textPrimary,
    ...typeStyle('fare'),
    fontSize: 48,
    lineHeight: 52,
  },
  pinBlock: {
    backgroundColor: colors.bg,
    borderRadius: radii.card,
    paddingVertical: spacing.md,
  },
  tool: {
    flex: 1,
    minHeight: tapTarget.riderPrimaryHeightDp,
    borderRadius: radii.control,
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  toolPressed: {
    backgroundColor: colors.surface3,
  },
  toolLabel: {
    color: colors.textPrimary,
    ...typeStyle('label'),
  },
});
