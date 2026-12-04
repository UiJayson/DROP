import {
  BOARDING_PIN,
  filterPlaces,
  pickup,
  placeById,
  ratingTags,
  riderProfile,
} from '@drop/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { V2Api } from './api';
import {
  CashIcon,
  Chevron,
  KekePhoto,
  PrimaryButton,
  SearchIcon,
  Sheet,
  StarIcon,
  TabBar,
  Wheel,
  fontStyle,
} from './chrome';
import {
  DEMO_NOTE,
  activeQuote,
  clockMinutes,
  dayChoices,
  fareLabel,
  formatClock,
  formatKm,
  hourChoices,
  minuteChoices,
  periodChoices,
  rideMinutes,
  selectedOffer,
  tierPrice,
  visibleOffers,
} from './flow';
import { v2Color, v2Radius, v2Shadow, v2Size, v2Space } from './tokens';

function pickupTitle(lat: number, lng: number): string {
  const near = Math.abs(lat - pickup.lat) < 0.00045 && Math.abs(lng - pickup.lng) < 0.00045;
  return near ? pickup.title : 'Pinned on the map';
}

export function HomeScreen({ state, dispatch, onSheet, bottom }: V2Api) {
  const recents = filterPlaces('');
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet
        testID="v2-screen-home"
        onLayout={onSheet}
        footer={
          <TabBar tab="home" bottom={bottom} onTab={(tab) => dispatch({ type: 'tab', tab })} />
        }
      >
        <Text style={fontStyle('title', 'semibold')}>Where to?</Text>
        <Text style={styles.sub}>Festac Town · sample area</Text>
        <Pressable
          accessibilityRole="button"
          testID="v2-where"
          onPress={() => dispatch({ type: 'openSearch' })}
          style={styles.search}
        >
          <SearchIcon />
          <Text style={fontStyle('body', 'medium', v2Color.textSecondary)}>Where to?</Text>
        </Pressable>
        <View style={styles.pair}>
          <Pressable
            accessibilityRole="button"
            testID="v2-ride-now"
            onPress={() => dispatch({ type: 'openSearch' })}
            style={styles.rideCard}
          >
            <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>Now</Text>
            <Text style={fontStyle('headline', 'semibold')}>Ride</Text>
            <Text style={styles.cardNote}>A keke nearby</Text>
            <KekePhoto style={styles.cardKeke} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            testID="v2-schedule"
            onPress={() => dispatch({ type: 'openSchedule' })}
            style={styles.laterCard}
          >
            <Text style={fontStyle('caption', 'medium', 'rgba(255,255,255,0.7)')}>Later</Text>
            <Text style={fontStyle('headline', 'semibold', v2Color.onInk)}>Schedule</Text>
            <Text style={fontStyle('caption', 'regular', 'rgba(255,255,255,0.72)')}>
              Book for later
            </Text>
          </Pressable>
        </View>
        <View style={styles.sectionRow}>
          <Text style={fontStyle('label', 'semibold')}>Services</Text>
          <Pressable
            accessibilityRole="button"
            testID="v2-services"
            onPress={() => dispatch({ type: 'sheet', sheet: 'services' })}
          >
            <Text style={fontStyle('label', 'medium', v2Color.textSecondary)}>See all</Text>
          </Pressable>
        </View>
        <View style={styles.chips}>
          <View style={styles.chipOn}>
            <Text style={fontStyle('label', 'semibold', v2Color.onInk)}>Keke</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            testID="v2-cash"
            onPress={() => dispatch({ type: 'sheet', sheet: 'cash' })}
            style={styles.chip}
          >
            <Text style={fontStyle('label', 'medium')}>Cash</Text>
          </Pressable>
        </View>
        <Text style={[fontStyle('label', 'semibold'), styles.block]}>Recent</Text>
        {recents.map((place) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            testID={`v2-place-${place.id}`}
            onPress={() => dispatch({ type: 'pickPlace', id: place.id })}
            style={styles.row}
          >
            <View style={styles.dot} />
            <View style={styles.rowCopy}>
              <Text style={fontStyle('body', 'medium')}>{place.name}</Text>
              <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                {place.detail}
              </Text>
            </View>
            <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>
              {formatKm(place.distanceM)}
            </Text>
          </Pressable>
        ))}
        <View style={styles.tabPad} accessibilityElementsHidden />
      </Sheet>
    </View>
  );
}

export function SearchScreen({ state, dispatch, onSheet }: V2Api) {
  const places = filterPlaces(state.query);
  return (
    <View pointerEvents="none" style={styles.fill}>
      <View pointerEvents="auto" style={styles.floatCard}>
        <View style={styles.locRow}>
          <View style={styles.pinBlack} />
          <View style={styles.rowCopy}>
            <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>Pickup</Text>
            <Text style={fontStyle('body', 'semibold')}>
              {pickupTitle(state.pickupLat, state.pickupLng)}
            </Text>
          </View>
        </View>
        <View style={styles.locRule} />
        <View style={styles.locRow}>
          <View style={styles.pinAccent} />
          <TextInput
            accessibilityLabel="Destination"
            testID="v2-search-input"
            value={state.query}
            onChangeText={(query) => dispatch({ type: 'search', query })}
            placeholder="Your destination"
            placeholderTextColor={v2Color.textTertiary}
            style={styles.input}
          />
        </View>
      </View>
      <View pointerEvents="none" style={styles.end}>
        <Sheet testID="v2-screen-search" onLayout={onSheet}>
          <Text style={fontStyle('label', 'semibold')}>
            {state.query.trim() ? 'Matches' : 'Recent places'}
          </Text>
          {places.length === 0 ? (
            <Text style={styles.sub}>Nothing in the Festac sample list matches that.</Text>
          ) : null}
          {places.map((place) => (
            <Pressable
              key={place.id}
              accessibilityRole="button"
              testID={`v2-place-${place.id}`}
              onPress={() => dispatch({ type: 'pickPlace', id: place.id })}
              style={styles.row}
            >
              <View style={[styles.dot, place.restricted && styles.dotOff]} />
              <View style={styles.rowCopy}>
                <Text style={fontStyle('body', 'medium')}>{place.name}</Text>
                <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                  {place.detail}
                </Text>
              </View>
              <Chevron color={v2Color.textTertiary} />
            </Pressable>
          ))}
        </Sheet>
      </View>
    </View>
  );
}

export function PickupScreen({ state, dispatch, onSheet, bottom }: V2Api) {
  const place = state.placeId ? placeById(state.placeId) : undefined;
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet
        testID="v2-screen-pickup"
        onLayout={onSheet}
        footer={
          <View style={[styles.footerPad, { paddingBottom: bottom }]}>
            <PrimaryButton
              label="Confirm pickup"
              testID="v2-confirm-pickup"
              onPress={() => dispatch({ type: 'confirmPickup' })}
            />
          </View>
        }
      >
        <View style={styles.sectionRow}>
          <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>
            Select a pickup point
          </Text>
          <Pressable
            accessibilityRole="button"
            testID="v2-search-again"
            onPress={() => dispatch({ type: 'openSearch' })}
            style={styles.searchPill}
          >
            <Text style={fontStyle('label', 'semibold')}>Search</Text>
          </Pressable>
        </View>
        <Text style={fontStyle('title', 'semibold')}>
          {pickupTitle(state.pickupLat, state.pickupLng)}
        </Text>
        <Text testID="v2-pickup-coord" style={styles.sub}>
          {state.pickupLat.toFixed(5)}, {state.pickupLng.toFixed(5)}
          {place ? ` · to ${place.name}` : ''}
        </Text>
        <Text style={styles.blockLabel}>Landmark note</Text>
        <TextInput
          accessibilityLabel="Landmark note"
          testID="v2-landmark"
          value={state.landmark}
          onChangeText={(note) => dispatch({ type: 'setLandmark', note })}
          placeholder="Near Shoprite gate, blue kiosk"
          placeholderTextColor={v2Color.textTertiary}
          style={styles.field}
        />
        <Text style={styles.demo}>
          Drag the map. The pin stays put. This does not call a rider.
        </Text>
      </Sheet>
    </View>
  );
}

export function ChooseScreen({ state, dispatch, onSheet, bottom, routeKind }: V2Api) {
  const quote = activeQuote(state);
  const place = state.placeId ? placeById(state.placeId) : undefined;
  const minutes = place ? rideMinutes(place.distanceM) : 20;
  const tiers = [
    {
      id: 'drop' as const,
      name: 'DROP Keke',
      detail: `About ${minutes} min · your offer`,
      badge: 'Faster',
    },
    {
      id: 'shared' as const,
      name: 'Shared keke',
      detail: 'Rider may already have passengers',
      badge: '',
    },
  ];
  const routeCopy =
    routeKind === 'road'
      ? 'Route follows the roads'
      : routeKind === 'straight'
        ? 'Straight line. Road routing was unavailable.'
        : 'Drawing the route…';
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet
        testID="v2-screen-choose"
        onLayout={onSheet}
        footer={
          <View style={[styles.footerPad, { paddingBottom: bottom }]}>
            <PrimaryButton
              label={state.schedule.active ? 'Reserve DROP Keke' : 'Find a keke'}
              testID="v2-request"
              onPress={() => dispatch({ type: 'request' })}
            />
          </View>
        }
      >
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Choose a keke</Text>
        <Text style={styles.kicker}>Recommended</Text>
        {tiers.map((tier) => {
          const on = state.tier === tier.id;
          return (
            <Pressable
              key={tier.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              testID={`v2-tier-${tier.id}`}
              onPress={() => dispatch({ type: 'setTier', tier: tier.id })}
              style={[styles.option, on && styles.optionOn]}
            >
              <KekePhoto style={styles.optionKeke} />
              <View style={styles.rowCopy}>
                <View style={styles.nameRow}>
                  <Text style={fontStyle('headline', 'semibold')}>{tier.name}</Text>
                  {tier.badge ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{tier.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                  {tier.detail}
                </Text>
              </View>
              <Text style={fontStyle('price', 'bold')}>{fareLabel(tierPrice(state, tier.id))}</Text>
            </Pressable>
          );
        })}
        <View style={styles.stepper}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease fare by 50 naira"
            testID="v2-fare-minus"
            onPress={() => dispatch({ type: 'stepFare', direction: -1 })}
            style={styles.step}
          >
            <Text style={styles.stepGlyph}>−</Text>
          </Pressable>
          <Text testID="v2-fare" style={fontStyle('title', 'bold')}>
            {fareLabel(state.offerKobo)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase fare by 50 naira"
            testID="v2-fare-plus"
            onPress={() => dispatch({ type: 'stepFare', direction: 1 })}
            style={styles.step}
          >
            <Text style={styles.stepGlyph}>+</Text>
          </Pressable>
        </View>
        <Text style={styles.range}>
          {quote
            ? `Riders usually take ${fareLabel(quote.suggestedLowKobo)}–${fareLabel(quote.suggestedHighKobo)}`
            : 'Set a destination to see the suggested range.'}
        </Text>
        <Text testID="v2-route-kind" style={styles.range}>
          {routeCopy}
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="v2-cash-row"
          onPress={() => dispatch({ type: 'sheet', sheet: 'cash' })}
          style={styles.cashRow}
        >
          <CashIcon />
          <View style={styles.rowCopy}>
            <Text style={fontStyle('body', 'semibold')}>Cash</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
              Pay the rider when you arrive
            </Text>
          </View>
          <Chevron color={v2Color.textTertiary} />
        </Pressable>
      </Sheet>
    </View>
  );
}

export function ScheduleScreen({ state, dispatch, onSheet, bottom }: V2Api) {
  const days = useMemo(() => dayChoices(), []);
  const place = state.placeId ? placeById(state.placeId) : undefined;
  const minutes = place ? rideMinutes(place.distanceM) : 20;
  const start = clockMinutes(state.schedule.hour, state.schedule.minute, state.schedule.period);
  const pickupClock =
    state.schedule.when === 'pickup' ? formatClock(start) : formatClock(start - minutes);
  const dropClock =
    state.schedule.when === 'dropoff' ? formatClock(start) : formatClock(start + minutes);
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet
        testID="v2-screen-schedule"
        onLayout={onSheet}
        footer={
          <View style={[styles.footerPad, { paddingBottom: bottom }]}>
            <PrimaryButton
              label="Next"
              testID="v2-schedule-next"
              onPress={() => dispatch({ type: 'confirmSchedule' })}
            />
          </View>
        }
      >
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Schedule your ride</Text>
        <Text style={[styles.sub, styles.center]}>Book in advance, stick to your schedule</Text>
        <View style={styles.segment}>
          {(['pickup', 'dropoff'] as const).map((when) => {
            const on = state.schedule.when === when;
            return (
              <Pressable
                key={when}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                testID={`v2-when-${when}`}
                onPress={() => dispatch({ type: 'setSchedule', patch: { when } })}
                style={[styles.segmentItem, on && styles.segmentOn]}
              >
                <Text style={fontStyle('label', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                  {when === 'pickup' ? 'Pickup at' : 'Drop-off by'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.wheels}>
          <View pointerEvents="none" style={styles.wheelBand} />
          <Wheel
            band={false}
            testID="v2-day"
            items={days}
            value={days[state.schedule.dayIndex] ?? 'Today'}
            onChange={(label) =>
              dispatch({
                type: 'setSchedule',
                patch: { dayIndex: Math.max(0, days.indexOf(label)) },
              })
            }
          />
          <Wheel
            band={false}
            testID="v2-hour"
            items={hourChoices}
            value={String(state.schedule.hour)}
            onChange={(label) => dispatch({ type: 'setSchedule', patch: { hour: Number(label) } })}
          />
          <Wheel
            band={false}
            testID="v2-minute"
            items={minuteChoices}
            value={String(state.schedule.minute).padStart(2, '0')}
            onChange={(label) =>
              dispatch({ type: 'setSchedule', patch: { minute: Number(label) } })
            }
          />
          <Wheel
            band={false}
            testID="v2-period"
            items={periodChoices}
            value={state.schedule.period}
            onChange={(label) =>
              dispatch({
                type: 'setSchedule',
                patch: { period: label === 'pm' ? 'pm' : 'am' },
              })
            }
          />
        </View>
        <LinearGradient
          colors={[v2Color.bannerStart, v2Color.bannerEnd]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.banner}
        >
          <Text style={fontStyle('body', 'semibold')}>
            {pickupClock} pickup · {dropClock} drop-off
          </Text>
          <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
            {place
              ? `About ${minutes} min ride`
              : `About ${minutes} min. Choose a destination next.`}
          </Text>
        </LinearGradient>
        <Text style={styles.demo}>{DEMO_NOTE}</Text>
      </Sheet>
    </View>
  );
}

export function FindingScreen({ state, dispatch, onSheet, bottom }: V2Api) {
  useEffect(() => {
    const timer = setTimeout(() => dispatch({ type: 'showOffers' }), 2800);
    return () => clearTimeout(timer);
  }, [dispatch]);
  return (
    <View pointerEvents="none" style={styles.end}>
      <Radar />
      <Sheet testID="v2-screen-finding" onLayout={onSheet}>
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Finding riders</Text>
        <Text style={[styles.sub, styles.center]}>
          Sample offers for {fareLabel(state.offerKobo)}. Nobody is being called.
        </Text>
        <View style={[styles.footerPad, { paddingBottom: bottom }]}>
          <PrimaryButton
            label="See sample offers"
            testID="v2-see-offers"
            onPress={() => dispatch({ type: 'showOffers' })}
          />
        </View>
      </Sheet>
    </View>
  );
}

function Radar() {
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.7] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] });
  return (
    <View pointerEvents="none" style={styles.radarWrap}>
      <Animated.View style={[styles.radarRing, { opacity, transform: [{ scale }] }]} />
      <View style={styles.radarCore} />
    </View>
  );
}

export function OffersScreen({ state, dispatch, onSheet, bottom }: V2Api) {
  const offers = visibleOffers(state);
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet testID="v2-screen-offers" onLayout={onSheet}>
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Offers</Text>
        <Text style={[styles.sub, styles.center]}>Sample riders. Not live.</Text>
        {offers.length === 0 ? (
          <View style={{ paddingBottom: bottom }}>
            <Text style={[styles.sub, styles.center]}>No sample offers left.</Text>
            <PrimaryButton
              label="Change the fare"
              testID="v2-revise"
              onPress={() => dispatch({ type: 'reviseFare' })}
            />
          </View>
        ) : null}
        {offers.map((offer) => (
          <View key={offer.id} style={styles.offer} testID={`v2-offer-${offer.id}`}>
            <View style={styles.avatar}>
              <Text style={fontStyle('headline', 'semibold')}>{offer.name.slice(0, 1)}</Text>
            </View>
            <View style={styles.rowCopy}>
              <Text style={fontStyle('headline', 'semibold')}>{offer.name}</Text>
              <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                {offer.rating.toFixed(2)} · {offer.plate} · {offer.etaMin} min
              </Text>
              <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>
                {offer.kind === 'accept' ? 'Accepts your fare' : 'Counter offer'}
                {offer.seats > 0 ? ` · ${offer.seats} already aboard` : ''}
              </Text>
            </View>
            <View style={styles.offerSide}>
              <Text style={fontStyle('headline', 'bold')}>{fareLabel(offer.amountKobo)}</Text>
              <Pressable
                accessibilityRole="button"
                testID={`v2-accept-${offer.id}`}
                onPress={() => dispatch({ type: 'acceptOffer', id: offer.id })}
                style={styles.accept}
              >
                <Text style={fontStyle('label', 'semibold', v2Color.onInk)}>Accept</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                testID={`v2-decline-${offer.id}`}
                onPress={() => dispatch({ type: 'declineOffer', id: offer.id })}
              >
                <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>Pass</Text>
              </Pressable>
            </View>
          </View>
        ))}
        <View style={{ height: bottom }} />
      </Sheet>
    </View>
  );
}

export function TripScreen({ state, dispatch, onSheet, bottom }: V2Api) {
  const offer = selectedOffer(state) ?? {
    name: riderProfile.name,
    plate: riderProfile.plate,
    rating: riderProfile.rating,
    colour: riderProfile.colour,
    amountKobo: state.agreedKobo ?? state.offerKobo,
    etaMin: 3,
  };
  const fare = state.agreedKobo ?? offer.amountKobo;
  const title =
    state.tripPhase === 'arriving'
      ? 'Rider assigned'
      : state.tripPhase === 'ontrip'
        ? 'On the trip'
        : 'Pay cash';
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet testID="v2-screen-trip" onLayout={onSheet}>
        <Text style={styles.kicker}>Sample trip</Text>
        <Text style={fontStyle('title', 'semibold')}>{title}</Text>
        <View style={styles.offer}>
          <View style={styles.avatar}>
            <Text style={fontStyle('headline', 'semibold')}>{offer.name.slice(0, 1)}</Text>
          </View>
          <View style={styles.rowCopy}>
            <Text style={fontStyle('headline', 'semibold')}>{offer.name}</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
              {offer.colour} keke · {offer.plate} · {offer.rating.toFixed(2)}
            </Text>
          </View>
          <Text style={fontStyle('headline', 'bold')}>{fareLabel(fare)}</Text>
        </View>
        <Text style={styles.blockLabel}>Boarding PIN</Text>
        <Text testID="v2-pin" style={styles.pin}>
          {BOARDING_PIN.split('').join(' ')}
        </Text>
        <Text style={styles.sub}>Tell the rider this PIN. This demo does not check it.</Text>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            testID="v2-call"
            onPress={() => dispatch({ type: 'sheet', sheet: 'call' })}
            style={styles.action}
          >
            <Text style={fontStyle('label', 'semibold')}>Call</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            testID="v2-share"
            onPress={() => dispatch({ type: 'sheet', sheet: 'share' })}
            style={styles.action}
          >
            <Text style={fontStyle('label', 'semibold')}>Share</Text>
          </Pressable>
        </View>
        <View style={{ paddingBottom: bottom }}>
          {state.tripPhase === 'arriving' ? (
            <PrimaryButton
              label="Sample: I've met the keke"
              testID="v2-boarded"
              onPress={() => dispatch({ type: 'boarded' })}
            />
          ) : null}
          {state.tripPhase === 'ontrip' ? (
            <PrimaryButton
              label="Sample: end the trip"
              testID="v2-end"
              onPress={() => dispatch({ type: 'endTrip' })}
            />
          ) : null}
          {state.tripPhase === 'cash' ? (
            <>
              <Text style={[styles.sub, styles.center]}>
                Pay {fareLabel(fare)} cash to the rider. The app does not take it.
              </Text>
              <PrimaryButton
                label="Sample: rider confirmed the cash"
                testID="v2-paid"
                onPress={() => dispatch({ type: 'paid' })}
              />
            </>
          ) : null}
        </View>
      </Sheet>
    </View>
  );
}

export function RateScreen({ state, dispatch, bottom }: V2Api) {
  const offer = selectedOffer(state);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-rate">
      <Text style={fontStyle('title', 'semibold')}>How was the ride?</Text>
      <Text style={styles.sub}>{offer?.name ?? riderProfile.name} · sample rating, not saved</Text>
      <View style={styles.stars}>
        {([1, 2, 3, 4, 5] as const).map((star) => (
          <Pressable
            key={star}
            accessibilityRole="button"
            accessibilityLabel={`${star} star`}
            testID={`v2-star-${star}`}
            onPress={() => dispatch({ type: 'setStars', stars: star })}
          >
            <StarIcon on={star <= state.stars} />
          </Pressable>
        ))}
      </View>
      <View style={styles.chips}>
        {ratingTags.map((tag) => {
          const on = state.tags.includes(tag);
          return (
            <Pressable
              key={tag}
              accessibilityRole="button"
              testID={`v2-tag-${tag}`}
              onPress={() => dispatch({ type: 'toggleTag', tag })}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={fontStyle('label', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                {tag}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.grow} />
      <View style={{ paddingBottom: bottom }}>
        <PrimaryButton label="Done" testID="v2-done" onPress={() => dispatch({ type: 'finish' })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  end: { flex: 1, justifyContent: 'flex-end' },
  page: {
    flex: 1,
    backgroundColor: v2Color.bg,
    paddingHorizontal: v2Space.lg,
    paddingTop: 8,
  },
  grow: { flex: 1 },
  sub: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 4, marginBottom: 12 },
  center: { textAlign: 'center' },
  demo: {
    ...fontStyle('caption', 'regular', v2Color.textTertiary),
    marginTop: 8,
    marginBottom: 4,
  },
  search: {
    height: v2Size.input,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    marginTop: 12,
  },
  pair: { flexDirection: 'row', gap: 12, marginTop: 14 },
  rideCard: {
    flex: 1,
    minHeight: 96,
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.lg,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: 12,
    overflow: 'hidden',
    ...v2Shadow.card,
  },
  laterCard: {
    flex: 1,
    minHeight: 96,
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.lg,
    padding: 12,
  },
  cardNote: { ...fontStyle('caption', 'regular', v2Color.textSecondary), marginTop: 4 },
  cardKeke: { position: 'absolute', width: 86, height: 64, right: -6, bottom: -4 },
  sectionRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    height: v2Size.chip,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Color.bg,
  },
  chipOn: {
    height: v2Size.chip,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: { marginTop: 14 },
  tabPad: { height: 18 },
  footerPad: { paddingHorizontal: v2Space.lg, paddingBottom: v2Space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
  },
  rowCopy: { flex: 1, gap: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.ink },
  dotOff: { backgroundColor: v2Color.danger },
  floatCard: {
    marginTop: 72,
    marginHorizontal: 16,
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.lg,
    padding: 14,
    ...v2Shadow.card,
  },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  locRule: { height: 1, backgroundColor: v2Color.line, marginVertical: 10, marginLeft: 22 },
  pinBlack: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.ink },
  pinAccent: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.accent },
  input: {
    flex: 1,
    ...fontStyle('body', 'medium'),
    paddingVertical: 4,
  },
  searchPill: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockLabel: { ...fontStyle('label', 'medium', v2Color.textSecondary), marginBottom: 8 },
  field: {
    height: v2Size.input,
    borderRadius: v2Radius.md,
    backgroundColor: v2Color.fill,
    paddingHorizontal: 14,
    ...fontStyle('body', 'regular'),
  },
  kicker: {
    ...fontStyle('caption', 'semibold', v2Color.textSecondary),
    marginBottom: 8,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: v2Radius.md,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: 10,
    marginBottom: 10,
  },
  optionOn: { borderColor: v2Color.accent, backgroundColor: v2Color.accentSoft, borderWidth: 1.5 },
  optionKeke: { width: 72, height: 52 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { ...fontStyle('caption', 'semibold', v2Color.onInk), fontSize: 11, lineHeight: 14 },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGlyph: { ...fontStyle('title', 'medium'), lineHeight: 28 },
  range: {
    ...fontStyle('caption', 'regular', v2Color.textSecondary),
    textAlign: 'center',
    marginTop: 6,
  },
  cashRow: {
    marginTop: 14,
    borderRadius: v2Radius.md,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: v2Color.fill,
    borderRadius: v2Radius.pill,
    padding: 4,
    marginTop: 8,
  },
  segmentItem: {
    flex: 1,
    height: 40,
    borderRadius: v2Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentOn: { backgroundColor: v2Color.ink },
  wheels: { flexDirection: 'row', gap: 4, marginTop: 8, position: 'relative' },
  wheelBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: v2Size.wheel * 2,
    height: v2Size.wheel,
    backgroundColor: v2Color.fill,
    borderRadius: 12,
  },
  banner: { borderRadius: v2Radius.md, padding: 14, marginTop: 8, alignItems: 'center', gap: 2 },
  radarWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 90,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRing: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(222, 126, 43, 0.28)',
  },
  radarCore: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: v2Color.accent,
    borderWidth: 3,
    borderColor: v2Color.bg,
  },
  offer: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerSide: { alignItems: 'flex-end', gap: 6 },
  accept: {
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  action: {
    flex: 1,
    height: 44,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    ...fontStyle('display', 'semibold'),
    letterSpacing: 8,
    marginBottom: 4,
  },
  stars: { flexDirection: 'row', gap: 10, marginVertical: 16 },
});
