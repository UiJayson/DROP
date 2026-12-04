import { BOARDING_PIN, formatNaira, pickup, placeById, ratingTags } from '@drop/shared';
import { Button, DemoBridge, Notice, PinDigits, Screen, Sheet, Stars, StatusPill } from '@drop/ui';
import { colors, spacing } from '@drop/ui-tokens';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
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
          <Text style={layout.headline}>{offer?.name ?? 'Your rider'}</Text>
          <Text style={layout.plate}>
            {offer ? `${offer.colour} Keke · ${offer.plate}` : 'Check the plate'}
          </Text>
          <Text style={layout.secondary}>
            {offer
              ? booking.enabled
                ? `${offer.rating.toFixed(2)} · ${offer.rides.toLocaleString('en-NG')} rides`
                : `Demo rider · ${offer.rating.toFixed(2)} · ${offer.rides.toLocaleString('en-NG')} rides`
              : ''}
          </Text>
          {offer && offer.seats > 0 ? (
            <StatusPill tone="orange" label={`Carrying ${offer.seats} passengers`} />
          ) : null}
          <Text style={layout.footnote}>Agreed fare · cash</Text>
          <Text style={layout.fare}>{offer ? formatNaira(offer.amountKobo) : ''}</Text>
          <View style={layout.pinHero}>
            <Text style={layout.footnote}>
              {booking.enabled ? 'Boarding PIN' : 'Demo PIN'} · tell {offer?.name ?? 'the rider'}
            </Text>
            <PinDigits value={pin ?? ''} />
            <Text style={layout.footnote}>Check the plate, then tell them this PIN.</Text>
          </View>
          <View style={layout.actions}>
            <View style={layout.grow}>
              <Button
                size="compact"
                label="Call"
                variant="secondary"
                onPress={() => setTool('call')}
                testID="call-rider"
              />
            </View>
            <View style={layout.grow}>
              <Button
                size="compact"
                label="Share"
                variant="secondary"
                onPress={() => setTool('share')}
                testID="share-trip"
              />
            </View>
            <View style={layout.grow}>
              <Button
                size="compact"
                label="Report"
                variant="secondary"
                onPress={() => setTool('report')}
                testID="report"
              />
            </View>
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
            variant="danger"
            onPress={() => dispatch({ type: 'cancel' })}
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
        <Text style={layout.footnote}>Agreed fare · cash</Text>
        <Text style={layout.fare}>{offer ? formatNaira(offer.amountKobo) : ''}</Text>
        <Text style={layout.footnote}>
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
      <View style={[layout.center, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Text style={layout.footnote}>Pay the rider in cash</Text>
        <Text accessibilityRole="header" style={layout.fare}>
          {amount}
        </Text>
        <Text style={layout.body}>
          {booking.enabled
            ? `Hand ${amount} to ${offer?.name ?? 'your rider'}. They confirm it on their phone. The fare cannot change.`
            : `Demo payment. This is not a real charge. You would hand ${amount} cash to ${offer?.name ?? 'your rider'}.`}
        </Text>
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
          layout.center,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
            flexGrow: 1,
          },
        ]}
      >
        {notice ? <Notice message={notice} /> : null}
        <Text style={[layout.headline, { color: state.dispute ? colors.warning : colors.success }]}>
          {state.dispute
            ? demo
              ? 'Demo: payment flagged'
              : 'Payment flagged'
            : demo
              ? 'Demo cash recorded'
              : 'Paid'}
        </Text>
        <Text accessibilityRole="header" style={layout.title}>
          Rate {offer?.name ?? 'your rider'}
        </Text>
        <Stars value={state.stars} onChange={(stars) => dispatch({ type: 'setStars', stars })} />
        <View style={[layout.actions, { flexWrap: 'wrap', justifyContent: 'center' }]}>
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
      </ScrollView>
    </Screen>
  );
}
