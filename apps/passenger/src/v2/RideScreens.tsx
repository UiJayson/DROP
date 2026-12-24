import { BOARDING_PIN, canonicalPickup, ratingTags } from '@drop/shared';
import { useEffect, useMemo } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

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

function pickupTitle(lat: number, lng: number, title: string): string {
  const near =
    Math.abs(lat - canonicalPickup.lat) < 0.0008 && Math.abs(lng - canonicalPickup.lng) < 0.0008;
  return near ? title : 'Nearby street';
}

export function HomeScreen({
  dispatch,
  onSheet,
  bottom,
  places,
  pickupArea,
  mode,
  zoneLabel,
}: V2Api) {
  const recents = places.filter((place) => place.recent);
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
        <Text style={styles.sub}>
          {pickupArea}
          {mode === 'demo' ? ' · Demo' : ''}
        </Text>
        <Text style={styles.sub}>{zoneLabel}</Text>
        {mode === 'live' ? (
          <View style={styles.pair}>
            <Pressable
              accessibilityRole="button"
              testID="v2-home-safety"
              onPress={() => dispatch({ type: 'openSafety' })}
              style={styles.searchPill}
            >
              <Text style={fontStyle('label', 'semibold')}>Safety</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              testID="v2-home-notifications"
              onPress={() => dispatch({ type: 'openNotifications' })}
              style={styles.searchPill}
            >
              <Text style={fontStyle('label', 'semibold')}>Notifications</Text>
            </Pressable>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          testID="v2-where"
          onPress={() => dispatch({ type: 'openSearch' })}
          style={styles.search}
        >
          <SearchIcon />
          <Text style={fontStyle('body', 'medium', v2Color.textSecondary)}>Search a place</Text>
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

export function SearchScreen({
  state,
  dispatch,
  onSheet,
  places,
  pickupTitle: title,
  pickupArea,
}: V2Api) {
  const matches = state.query.trim()
    ? places.filter(
        (place) =>
          place.id.startsWith('g:') ||
          `${place.name} ${place.detail}`.toLowerCase().includes(state.query.trim().toLowerCase()),
      )
    : places.filter((place) => place.recent);
  return (
    <View pointerEvents="none" style={styles.fill}>
      <View pointerEvents="auto" style={styles.floatCard}>
        <View style={styles.pinRail}>
          <View style={styles.pinBlack} />
          <View style={styles.pinStem} />
          <View style={styles.pinAccent} />
        </View>
        <View style={styles.locCopy}>
          <View style={styles.locRow}>
            <View style={styles.rowCopy}>
              <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>
                Pickup location
              </Text>
              <Text style={fontStyle('body', 'semibold')}>
                {pickupTitle(state.pickupLat, state.pickupLng, title)}
              </Text>
            </View>
          </View>
          <View style={styles.locRow}>
            <View style={styles.rowCopy}>
              <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>
                Your destination
              </Text>
              <TextInput
                accessibilityLabel="Destination"
                testID="v2-search-input"
                value={state.query}
                onChangeText={(query) => dispatch({ type: 'search', query })}
                placeholder={`Search a place in ${pickupArea}`}
                placeholderTextColor={v2Color.textTertiary}
                style={styles.input}
              />
            </View>
          </View>
        </View>
      </View>
      <View pointerEvents="none" style={styles.end}>
        <Sheet testID="v2-screen-search" onLayout={onSheet}>
          <Text style={fontStyle('label', 'semibold')}>
            {state.query.trim() ? 'Matches' : 'Recent places'}
          </Text>
          {matches.length === 0 ? (
            <Text style={styles.sub}>Nothing in the {pickupArea} list matches that.</Text>
          ) : null}
          {matches.some((place) => place.id.startsWith('g:')) ? (
            <Text style={styles.sub}>Google Maps</Text>
          ) : null}
          {matches.map((place) => (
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

export function PickupScreen({
  state,
  dispatch,
  onSheet,
  bottom,
  places,
  pickupTitle: title,
}: V2Api) {
  const place = places.find((item) => item.id === state.placeId);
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
        <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>
          Select a pickup point
        </Text>
        <View style={[styles.sectionRow, { marginTop: 2 }]}>
          <Text
            style={[
              fontStyle('title', 'semibold'),
              { flex: 1, marginRight: 10, fontSize: 17, lineHeight: 22 },
            ]}
          >
            {pickupTitle(state.pickupLat, state.pickupLng, title)}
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
        <View style={styles.addressRow}>
          <View style={styles.addressPin}>
            <Text style={styles.addressPinText}>P</Text>
          </View>
          <Text
            testID="v2-pickup-coord"
            style={fontStyle('caption', 'regular', v2Color.textSecondary)}
          >
            {state.pickupLat.toFixed(5)}, {state.pickupLng.toFixed(5)}
            {place ? ` · to ${place.name}` : ''}
          </Text>
        </View>
        <TextInput
          accessibilityLabel="Landmark note"
          testID="v2-landmark"
          value={state.landmark}
          onChangeText={(note) => dispatch({ type: 'setLandmark', note })}
          placeholder="Landmark note · blue kiosk by the gate"
          placeholderTextColor={v2Color.textTertiary}
          style={[styles.field, { marginTop: 8, height: 40 }]}
        />
      </Sheet>
    </View>
  );
}

export function ChooseScreen({
  state,
  dispatch,
  onSheet,
  bottom,
  routeKind,
  places,
  mode,
  quote: liveQuote,
}: V2Api) {
  const quote = mode === 'live' ? liveQuote : activeQuote(state);
  const place = places.find((item) => item.id === state.placeId);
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
              label={
                mode === 'live' && state.schedule.active
                  ? 'Find a keke now'
                  : state.schedule.active
                    ? 'Reserve DROP Keke'
                    : 'Find a keke'
              }
              testID="v2-request"
              onPress={() => dispatch({ type: 'request' })}
            />
          </View>
        }
      >
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Choose a keke</Text>
        <Text style={styles.chooseKicker}>Recommended</Text>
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
              <View style={styles.optionThumb}>
                <KekePhoto style={styles.optionKeke} />
              </View>
              <View style={styles.rowCopy}>
                <Text style={[fontStyle('headline', 'semibold'), { fontSize: 17, lineHeight: 22 }]}>
                  {tier.name}
                </Text>
                <Text
                  style={[
                    fontStyle('caption', 'regular', v2Color.textSecondary),
                    { fontSize: 13, lineHeight: 17 },
                  ]}
                >
                  {tier.detail}
                </Text>
              </View>
              <View style={styles.optionPrice}>
                <Text style={[fontStyle('price', 'semibold'), { fontSize: 17, lineHeight: 22 }]}>
                  {fareLabel(tierPrice(state, tier.id))}
                </Text>
                {tier.badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{tier.badge}</Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
        <View style={styles.stepper}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease fare by 50 naira"
            testID="v2-fare-minus"
            onPress={() => dispatch({ type: 'stepFare', direction: -1 })}
            style={({ pressed }) => [styles.step, pressed && styles.stepPressed]}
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
            style={({ pressed }) => [styles.step, pressed && styles.stepPressed]}
          >
            <Text style={styles.stepGlyph}>+</Text>
          </Pressable>
        </View>
        <Text style={styles.range}>
          {quote
            ? `Riders usually take ${fareLabel(quote.suggestedLowKobo)}–${fareLabel(quote.suggestedHighKobo)}`
            : 'Set a destination to see the suggested range.'}
        </Text>
        <Text testID="v2-route-kind" style={[styles.range, { marginBottom: 4 }]}>
          {routeCopy}
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="v2-cash-row"
          onPress={() => dispatch({ type: 'sheet', sheet: 'cash' })}
          style={styles.cashRow}
        >
          <CashIcon />
          <Text style={[fontStyle('body', 'semibold'), styles.rowCopy]}>Cash</Text>
          <Chevron color={v2Color.textTertiary} />
        </Pressable>
      </Sheet>
    </View>
  );
}

export function ScheduleScreen({ state, dispatch, onSheet, bottom, places, mode }: V2Api) {
  const days = useMemo(() => dayChoices(), []);
  const place = places.find((item) => item.id === state.placeId);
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
        <Text style={[fontStyle('title', 'semibold'), styles.center, styles.scheduleTitle]}>
          Schedule your ride
        </Text>
        <Text style={[styles.scheduleLead, styles.center]}>
          {mode === 'live'
            ? 'Scheduled booking is not live yet. You can still set a time, then request a keke now.'
            : 'Demo schedule only. Nothing is reserved.'}
        </Text>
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
          colors={[v2Color.bannerStart, '#FFFFFF', v2Color.bannerEnd] as [string, string, string]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.banner}
        >
          <Text style={[fontStyle('label', 'semibold'), styles.center]}>
            {pickupClock} pickup · {dropClock} drop-off
          </Text>
          <Text style={[fontStyle('caption', 'regular', v2Color.textSecondary), styles.center]}>
            About {minutes} min ride
          </Text>
        </LinearGradient>
      </Sheet>
    </View>
  );
}

export function FindingScreen({
  dispatch,
  onSheet,
  bottom,
  mode,
  onRaiseFare,
  onKeepWaiting,
}: V2Api) {
  useEffect(() => {
    if (mode !== 'demo') {
      return undefined;
    }
    const timer = setTimeout(() => dispatch({ type: 'showOffers' }), 2800);
    return () => clearTimeout(timer);
  }, [dispatch, mode]);
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet testID="v2-screen-finding" onLayout={onSheet}>
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Finding riders</Text>
        <Text style={[styles.sub, styles.center]}>
          {mode === 'demo'
            ? 'Nobody is being called. Demo offers only.'
            : 'Asking nearby keke riders.'}
        </Text>
        <View style={[styles.footerPad, { paddingBottom: bottom }]}>
          {mode === 'demo' ? (
            <PrimaryButton
              label="See sample offers"
              testID="v2-see-offers"
              onPress={() => dispatch({ type: 'showOffers' })}
            />
          ) : (
            <>
              <PrimaryButton
                label="Raise fare by ₦50"
                testID="v2-raise-fare"
                onPress={() => onRaiseFare?.()}
              />
              <PrimaryButton
                label="Keep looking"
                testID="v2-keep-waiting"
                onPress={() => onKeepWaiting?.()}
              />
              <PrimaryButton
                label="Cancel request"
                testID="v2-cancel-request"
                onPress={() => dispatch({ type: 'reviseFare' })}
              />
            </>
          )}
        </View>
      </Sheet>
    </View>
  );
}

export function OffersScreen({
  state,
  dispatch,
  onSheet,
  bottom,
  mode,
  liveOffers,
  onRaiseFare,
  onKeepWaiting,
}: V2Api) {
  const offers =
    mode === 'live'
      ? liveOffers.filter((offer) => !state.hiddenOfferIds.includes(offer.id))
      : visibleOffers(state);
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet testID="v2-screen-offers" onLayout={onSheet}>
        <Text style={[fontStyle('title', 'semibold'), styles.center]}>Offers</Text>
        <Text style={[styles.sub, styles.center]}>
          {mode === 'demo' ? 'Sample riders. Not live.' : 'Live offers from nearby riders.'}
        </Text>
        {offers.length === 0 ? (
          <View style={{ paddingBottom: bottom }}>
            <Text style={[styles.sub, styles.center]}>
              {mode === 'live' ? 'No open offers left.' : 'No sample offers left.'}
            </Text>
            {mode === 'live' ? (
              <>
                <PrimaryButton
                  label="Raise fare by ₦50"
                  testID="v2-raise-fare"
                  onPress={() => onRaiseFare?.()}
                />
                <PrimaryButton
                  label="Keep looking"
                  testID="v2-keep-waiting"
                  onPress={() => onKeepWaiting?.()}
                />
              </>
            ) : null}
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

export function TripScreen({
  state,
  dispatch,
  onSheet,
  bottom,
  mode,
  pin,
  riderName,
  riderPlate,
  riderColour,
  pinLocked,
  riderPhone,
  supportPhone,
}: V2Api) {
  const offer = selectedOffer(state) ?? {
    name: riderName ?? (mode === 'demo' ? 'Sample rider' : 'Your rider'),
    plate: riderPlate ?? (mode === 'demo' ? 'DEMO' : 'Check the plate'),
    rating: 0,
    colour: riderColour ?? 'Yellow',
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
  const shownPin = mode === 'live' ? pin : BOARDING_PIN;
  return (
    <View pointerEvents="none" style={styles.end}>
      <Sheet testID="v2-screen-trip" onLayout={onSheet}>
        <Text style={fontStyle('title', 'semibold')}>{title}</Text>
        <View style={styles.offer}>
          <View style={styles.avatar}>
            <Text style={fontStyle('headline', 'semibold')}>{offer.name.slice(0, 1)}</Text>
          </View>
          <View style={styles.rowCopy}>
            <Text style={fontStyle('headline', 'semibold')}>{offer.name}</Text>
            <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
              {offer.colour} keke · {offer.plate}
              {offer.rating > 0 ? ` · ${offer.rating.toFixed(2)}` : ''}
            </Text>
          </View>
          <Text style={fontStyle('headline', 'bold')}>{fareLabel(fare)}</Text>
        </View>
        <Text style={styles.blockLabel}>Boarding PIN</Text>
        <Text testID="v2-pin" style={styles.pin}>
          {(shownPin ?? '----').split('').join(' ')}
        </Text>
        <Text style={styles.sub}>
          {mode === 'demo'
            ? 'Demo PIN. Not checked.'
            : pinLocked
              ? 'This boarding PIN is locked after three failed tries. Only DROP support can unlock it.'
              : 'Show this PIN to the rider. It is checked before the trip starts.'}
        </Text>
        {mode === 'live' && pinLocked ? (
          <Text style={styles.sub} testID="v2-pin-locked">
            Stay with the keke if it is safe. Submit a PIN lockout report or call support. This
            screen cannot reset the lock.
          </Text>
        ) : null}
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
          {mode === 'live' ? (
            <Pressable
              accessibilityRole="button"
              testID="v2-report"
              onPress={() => dispatch({ type: 'openReport' })}
              style={styles.action}
            >
              <Text style={fontStyle('label', 'semibold')}>Report</Text>
            </Pressable>
          ) : null}
        </View>
        {mode === 'live' && pinLocked && supportPhone ? (
          <Text style={styles.sub}>Support: {supportPhone}</Text>
        ) : null}
        {mode === 'live' && !riderPhone ? (
          <Text style={styles.sub}>The rider phone is not available for this trip.</Text>
        ) : null}
        <View style={{ paddingBottom: bottom }}>
          {mode === 'demo' && state.tripPhase === 'arriving' ? (
            <PrimaryButton
              label="Sample: I've met the keke"
              testID="v2-boarded"
              onPress={() => dispatch({ type: 'boarded' })}
            />
          ) : null}
          {mode === 'demo' && state.tripPhase === 'ontrip' ? (
            <PrimaryButton
              label="Sample: end the trip"
              testID="v2-end"
              onPress={() => dispatch({ type: 'endTrip' })}
            />
          ) : null}
          {mode === 'live' && state.tripPhase !== 'cash' ? (
            <PrimaryButton
              label="Cancel trip"
              testID="v2-cancel-trip"
              onPress={() => dispatch({ type: 'reviseFare' })}
            />
          ) : null}
          {state.tripPhase === 'cash' ? (
            <>
              <Text style={[styles.sub, styles.center]}>
                Pay {fareLabel(fare)} cash to the rider. The app does not take it.
              </Text>
              <PrimaryButton
                label={mode === 'demo' ? 'Sample: rider confirmed the cash' : 'Done'}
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

export function RateScreen({ state, dispatch, bottom, mode, alreadyRated }: V2Api) {
  const offer = selectedOffer(state);
  return (
    <View pointerEvents="auto" style={styles.page} testID="v2-screen-rate">
      <Text style={fontStyle('title', 'semibold')}>
        {mode === 'live' ? 'How was the ride?' : 'How was the ride?'}
      </Text>
      <Text style={styles.sub}>
        {mode === 'live'
          ? alreadyRated
            ? 'You already rated this trip. Cash stays between you and the rider.'
            : 'Your rating is saved to this completed trip. Cash stays between you and the rider.'
          : `${offer?.name ?? 'Sample rider'} · not saved`}
      </Text>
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
    ...fontStyle('caption', 'regular', v2Color.textSecondary),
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
    marginTop: 8,
  },
  pair: { flexDirection: 'row', gap: 12, marginTop: 10 },
  rideCard: {
    flex: 1,
    minHeight: 88,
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
    minHeight: 88,
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.lg,
    padding: 12,
  },
  cardKeke: { position: 'absolute', width: 72, height: 52, right: 2, bottom: 2 },
  sectionRow: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    height: v2Size.chip,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    borderWidth: 1.5,
    borderColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Color.bg,
  },
  chipActive: { backgroundColor: v2Color.fillStrong },
  chipOn: {
    height: v2Size.chip,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: { marginTop: 14 },
  tabPad: { height: 10 },
  footerPad: { paddingHorizontal: v2Space.lg, paddingBottom: v2Space.sm, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: v2Color.line,
  },
  rowCopy: { flex: 1, gap: 2 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.ink },
  dotOff: { backgroundColor: v2Color.danger },
  floatCard: {
    marginTop: 72,
    marginHorizontal: 20,
    backgroundColor: v2Color.bg,
    borderRadius: v2Radius.lg,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    ...v2Shadow.card,
  },
  pinRail: { width: 12, alignItems: 'center', paddingTop: 6, paddingBottom: 6 },
  pinStem: {
    width: 1.5,
    flex: 1,
    minHeight: 18,
    backgroundColor: v2Color.line,
    marginVertical: 4,
  },
  locCopy: { flex: 1, gap: 10 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  pinBlack: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.ink },
  pinAccent: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.accent },
  input: {
    flex: 1,
    ...fontStyle('body', 'medium'),
    paddingVertical: 4,
    borderWidth: 0,
    ...({ outlineWidth: 0, outlineStyle: 'none' } as object),
  },
  searchPill: {
    height: 32,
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
  chooseKicker: {
    ...fontStyle('body', 'medium', v2Color.ink),
    fontSize: 15,
    lineHeight: 20,
    marginTop: 14,
    marginBottom: 10,
    textAlign: 'left',
    alignSelf: 'stretch',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    minHeight: 84,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  optionOn: {
    backgroundColor: v2Color.bg,
    borderWidth: 1.5,
    borderColor: v2Color.ink,
    ...v2Shadow.card,
  },
  optionThumb: {
    width: 64,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  optionKeke: { width: 60, height: 44 },
  optionPrice: { alignItems: 'flex-end', gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { ...fontStyle('caption', 'semibold', v2Color.onInk), fontSize: 11, lineHeight: 14 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    backgroundColor: v2Color.fill,
    borderRadius: v2Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addressPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressPinText: { ...fontStyle('caption', 'bold', v2Color.onInk), fontSize: 11, lineHeight: 14 },
  // Pill number field (coss pattern): one pill, minus/plus in end zones,
  // fare centered. Same ₦50 steps and testIDs as before.
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    height: 56,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.fill,
    paddingHorizontal: 4,
  },
  step: {
    width: 64,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPressed: { backgroundColor: v2Color.fillStrong },
  stepGlyph: { ...fontStyle('title', 'medium'), lineHeight: 28 },
  range: {
    ...fontStyle('caption', 'regular', v2Color.textSecondary),
    textAlign: 'center',
    marginTop: 2,
  },
  cashRow: {
    marginTop: 14,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F7F7F7',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scheduleTitle: { marginTop: 2 },
  scheduleLead: {
    ...fontStyle('label', 'regular', v2Color.textSecondary),
    marginTop: 6,
    marginBottom: 0,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: v2Color.fill,
    borderRadius: v2Radius.pill,
    padding: 3,
    marginTop: 12,
  },
  segmentItem: {
    flex: 1,
    height: 42,
    borderRadius: v2Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentOn: { backgroundColor: v2Color.ink, ...v2Shadow.float },
  wheels: { flexDirection: 'row', gap: 4, marginTop: 20, position: 'relative' },
  wheelBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: v2Size.wheel * 2 - 3,
    height: 36,
    backgroundColor: '#F2F2F2',
    borderRadius: 8,
  },
  banner: {
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 14,
    marginTop: 24,
    alignItems: 'center',
    gap: 2,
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
