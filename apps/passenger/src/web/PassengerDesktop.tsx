import { Feather } from '../v2/Feather';
import { BOARDING_PIN, ratingTags } from '@drop/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';

import { GlassButton } from '../components/glassyui/glass-button';
import { GlassSurface } from '../components/glassyui/glass-surface';
import type { V2Api } from '../v2/api';
import { HomeBoard } from '../v2/HomeBoard';
import { PrimaryButton, StarIcon, TabBar, fontStyle } from '../v2/chrome';
import {
  activeQuote,
  dayChoices,
  fareLabel,
  formatKm,
  rideMinutes,
  selectedOffer,
  tierPrice,
  visibleOffers,
} from '../v2/flow';
import { v2Color, v2Font, v2Radius, v2Shadow, v2Size } from '../v2/tokens';
import {
  WebAccountScreen,
  WebEditProfileScreen,
  WebNotificationsScreen,
  WebReportScreen,
  WebSafetyScreen,
  WebTripsScreen,
} from './PassengerExtras';
import { useAppPrefs } from './preferences';

function Step({ label }: { label: string }) {
  const { palette } = useAppPrefs();
  return <Text style={[styles.step, { color: palette.textSecondary }]}>{label}</Text>;
}

function PlaceRow({
  id,
  name,
  detail,
  meta,
  onPress,
}: {
  id: string;
  name: string;
  detail: string;
  meta?: string;
  onPress: () => void;
}) {
  const { palette } = useAppPrefs();
  return (
    <Pressable
      accessibilityRole="button"
      testID={`v2-place-${id}`}
      onPress={onPress}
      style={[styles.row, { borderBottomColor: palette.line }]}
    >
      <View style={styles.rowCopy}>
        <Text style={fontStyle('body', 'medium', palette.text)}>{name}</Text>
        <Text style={fontStyle('caption', 'light', palette.textSecondary)}>{detail}</Text>
      </View>
      {meta ? (
        <Text style={fontStyle('caption', 'regular', palette.textSecondary)}>{meta}</Text>
      ) : null}
    </Pressable>
  );
}

export function PassengerDesktopScreens({ api }: { api: V2Api }) {
  switch (api.state.route) {
    case 'search':
      return <DesktopSearch api={api} />;
    case 'pickup':
      return <DesktopPickup api={api} />;
    case 'choose':
      return <DesktopChoose api={api} />;
    case 'schedule':
      return <DesktopSchedule api={api} />;
    case 'finding':
      return <DesktopFinding api={api} />;
    case 'offers':
      return <DesktopOffers api={api} />;
    case 'trip':
      return <DesktopTrip api={api} />;
    case 'rate':
      return <DesktopRate api={api} />;
    case 'trips':
      return <WebTripsScreen {...api} />;
    case 'account':
      return <WebAccountScreen {...api} />;
    case 'safety':
      return <WebSafetyScreen {...api} />;
    case 'notifications':
      return <WebNotificationsScreen {...api} />;
    case 'editProfile':
      return <WebEditProfileScreen {...api} />;
    case 'report':
      return <WebReportScreen {...api} />;
    default:
      return <DesktopHome api={api} />;
  }
}

function DesktopHome({ api }: { api: V2Api }) {
  const { palette, t } = useAppPrefs();
  const saved = api.places.filter((place) => place.recent);
  return (
    <View style={[styles.panel, { backgroundColor: palette.bg }]} testID="v2-screen-home">
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Step label={t('home.bookKeke')} />
        <Text style={[styles.lead, { color: palette.textSecondary }]}>
          {api.pickupArea} · {t('home.lead')}
        </Text>
        <Text style={[styles.meta, { color: palette.textSecondary }]}>{api.zoneLabel}</Text>
        <HomeBoard dispatch={api.dispatch} />
        <Text style={[styles.section, { color: palette.text }]}>{t('home.savedPlaces')}</Text>
        {saved.map((place) => (
          <PlaceRow
            key={place.id}
            id={place.id}
            name={place.name}
            detail={place.detail}
            meta={formatKm(place.distanceM)}
            onPress={() => api.dispatch({ type: 'pickPlace', id: place.id })}
          />
        ))}
        <View style={styles.links}>
          <Pressable
            accessibilityRole="button"
            testID="v2-home-safety"
            onPress={() => api.dispatch({ type: 'openSafety' })}
          >
            <Text style={fontStyle('label', 'medium', palette.text)}>{t('home.safety')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            testID="v2-home-notifications"
            onPress={() => api.dispatch({ type: 'openNotifications' })}
          >
            <Text style={fontStyle('label', 'medium', palette.text)}>
              {t('home.notifications')}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      <TabBar tab="home" bottom={12} onTab={(tab) => api.dispatch({ type: 'tab', tab })} />
    </View>
  );
}

function DesktopSearch({ api }: { api: V2Api }) {
  const { palette, t } = useAppPrefs();
  const pickupRef = useRef<TextInputInstance | null>(null);
  const destRef = useRef<TextInputInstance | null>(null);
  const activeField = api.state.searchField;
  const showingPickup = activeField === 'pickup';
  const activeQuery = showingPickup ? api.state.pickupQuery : api.state.query;
  const matches = showingPickup
    ? (api.pickupSuggestions ?? [])
    : api.state.query.trim()
      ? api.places
      : api.places.filter((place) => place.recent);

  return (
    <View style={[styles.panel, { backgroundColor: palette.bg }]} testID="v2-screen-search">
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Step label={t('search.step')} />
        <Text style={[styles.heading, { color: palette.text }]}>{t('search.title')}</Text>
        <GlassSurface
          preset="subtle"
          elevation="none"
          style={[styles.glassInputPill, activeField === 'pickup' && styles.glassInputFocused]}
        >
          <Feather name="navigation" size={15} color={palette.textSecondary} />
          <TextInput
            ref={pickupRef}
            accessibilityLabel={t('search.pickupPlaceholder')}
            testID="v2-pickup-input"
            value={api.state.pickupQuery}
            onFocus={() => api.dispatch({ type: 'focusField', field: 'pickup' })}
            onChangeText={(query) => api.dispatch({ type: 'editPickupQuery', query })}
            placeholder={t('search.pickupPlaceholder')}
            placeholderTextColor={palette.textTertiary}
            style={[styles.pillInput, { color: palette.text }]}
          />
          {api.state.pickupQuery.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear pickup"
              testID="v2-clear-pickup"
              onPress={() => {
                api.dispatch({ type: 'editPickupQuery', query: '' });
                pickupRef.current?.focus();
              }}
              style={styles.clearBtn}
            >
              <Feather name="x" size={14} color={palette.textSecondary} />
            </Pressable>
          ) : null}
        </GlassSurface>
        <GlassSurface
          preset="subtle"
          elevation="none"
          style={[styles.glassInputPill, activeField === 'destination' && styles.glassInputFocused]}
        >
          <Feather name="search" size={15} color={palette.textSecondary} />
          <TextInput
            ref={destRef}
            accessibilityLabel={t('search.destination')}
            testID="v2-search-input"
            value={api.state.query}
            onFocus={() => api.dispatch({ type: 'focusField', field: 'destination' })}
            onChangeText={(query) => api.dispatch({ type: 'search', query })}
            placeholder={t('search.destPlaceholder')}
            placeholderTextColor={palette.textTertiary}
            style={[styles.pillInput, { color: palette.text }]}
          />
          {api.state.query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear destination"
              testID="v2-clear-destination"
              onPress={() => {
                api.dispatch({ type: 'search', query: '' });
                destRef.current?.focus();
              }}
              style={styles.clearBtn}
            >
              <Feather name="x" size={14} color={palette.textSecondary} />
            </Pressable>
          ) : null}
        </GlassSurface>
        <View style={styles.pillRow}>
          <GlassButton
            label={t('search.currentLocation')}
            icon={<Feather name="crosshair" size={13} color={palette.ink} />}
            testID="v2-pill-current-location"
            onPress={() => api.onLocate?.()}
          />
          <GlassButton
            label={t('search.pickup')}
            active={activeField === 'pickup'}
            icon={
              <Feather
                name="map-pin"
                size={13}
                color={activeField === 'pickup' ? palette.onInk : palette.ink}
              />
            }
            testID="v2-pill-pickup"
            onPress={() => {
              api.dispatch({ type: 'focusField', field: 'pickup' });
              pickupRef.current?.focus();
            }}
          />
          <GlassButton
            label={t('search.destination')}
            active={activeField === 'destination'}
            icon={
              <Feather
                name="flag"
                size={13}
                color={activeField === 'destination' ? palette.onInk : palette.ink}
              />
            }
            testID="v2-pill-destination"
            onPress={() => {
              api.dispatch({ type: 'focusField', field: 'destination' });
              destRef.current?.focus();
            }}
          />
        </View>
        <Text style={[styles.section, { color: palette.text }]}>
          {api.searchStatus === 'loading'
            ? t('search.searching')
            : showingPickup
              ? api.state.pickupQuery.trim()
                ? t('search.pickupSuggestions')
                : t('search.enterPickup')
              : api.state.query.trim()
                ? t('search.suggestions')
                : t('home.savedPlaces')}
        </Text>
        {matches.length === 0 && api.searchStatus !== 'loading' ? (
          <Text style={[styles.lead, { color: palette.textSecondary }]}>
            {activeQuery.trim().length >= 2
              ? t('search.noMatches')
              : showingPickup
                ? t('search.pickupHint')
                : t('search.destHint')}
          </Text>
        ) : null}
        {matches.map((place) => (
          <PlaceRow
            key={place.id}
            id={place.id}
            name={place.name}
            detail={place.detail}
            onPress={() => {
              if (showingPickup) {
                if (api.onSelectPickupPlace) {
                  api.onSelectPickupPlace(place);
                } else {
                  api.dispatch({
                    type: 'pickPickup',
                    lat: place.lat,
                    lng: place.lng,
                    label: place.name,
                  });
                }
                destRef.current?.focus();
              } else {
                api.dispatch({ type: 'pickPlace', id: place.id });
              }
            }}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function DesktopPickup({ api }: { api: V2Api }) {
  const [editingPickup, setEditingPickup] = useState(false);
  const pickupRef = useRef<TextInputInstance | null>(null);
  const place = api.places.find((item) => item.id === api.state.placeId);
  const suggestions =
    editingPickup && api.state.pickupQuery.trim().length >= 2
      ? (api.pickupSuggestions ?? []).slice(0, 5)
      : [];

  return (
    <View style={styles.panel} testID="v2-screen-pickup">
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Step label="Step 2 of 6" />
        <Text style={styles.heading}>Confirm pickup</Text>
        <Text style={styles.lead}>Type a pickup address or drag the map to adjust the pin.</Text>
        <GlassSurface
          preset="subtle"
          elevation="none"
          style={[styles.glassInputPill, editingPickup && styles.glassInputFocused]}
        >
          <Feather name="map-pin" size={15} color={v2Color.ink} />
          <TextInput
            ref={pickupRef}
            accessibilityLabel="Pickup address"
            testID="v2-pickup-input"
            value={api.state.pickupQuery}
            onFocus={() => setEditingPickup(true)}
            onChangeText={(query) => {
              setEditingPickup(true);
              api.dispatch({ type: 'editPickupQuery', query });
            }}
            placeholder="Enter pickup address"
            placeholderTextColor={v2Color.textTertiary}
            style={styles.pillInput}
          />
          {api.state.pickupQuery.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear pickup"
              testID="v2-clear-pickup"
              onPress={() => {
                setEditingPickup(true);
                api.dispatch({ type: 'editPickupQuery', query: '' });
                pickupRef.current?.focus();
              }}
              style={styles.clearBtn}
            >
              <Feather name="x" size={14} color={v2Color.textSecondary} />
            </Pressable>
          ) : null}
        </GlassSurface>
        {editingPickup && api.searchStatus === 'loading' ? (
          <Text style={styles.meta}>Searching…</Text>
        ) : null}
        {suggestions.length > 0 ? (
          <View style={styles.inlineSuggestions} testID="v2-pickup-suggestions">
            {suggestions.map((item) => (
              <PlaceRow
                key={item.id}
                id={`pickup-${item.id}`}
                name={item.name}
                detail={item.detail}
                onPress={() => {
                  if (api.onSelectPickupPlace) {
                    api.onSelectPickupPlace(item);
                  } else {
                    api.dispatch({
                      type: 'pickPickup',
                      lat: item.lat,
                      lng: item.lng,
                      label: item.name,
                    });
                  }
                  setEditingPickup(false);
                  pickupRef.current?.blur();
                }}
              />
            ))}
          </View>
        ) : null}
        <View style={styles.pillRow}>
          <GlassButton
            label="Current location"
            icon={<Feather name="crosshair" size={13} color={v2Color.ink} />}
            testID="v2-pill-current-location"
            onPress={() => {
              setEditingPickup(true);
              api.onLocate?.();
            }}
          />
          <GlassButton
            label="Pickup"
            active={editingPickup}
            icon={
              <Feather
                name="map-pin"
                size={13}
                color={editingPickup ? v2Color.onInk : v2Color.ink}
              />
            }
            testID="v2-pill-pickup"
            onPress={() => {
              setEditingPickup(true);
              pickupRef.current?.focus();
            }}
          />
          <GlassButton
            label="Destination"
            icon={<Feather name="flag" size={13} color={v2Color.ink} />}
            testID="v2-search-again"
            onPress={() => api.dispatch({ type: 'openSearch' })}
          />
        </View>
        <Text testID="v2-pickup-coord" style={styles.meta}>
          {api.state.pickupSet
            ? `${api.state.pickupLat.toFixed(5)}, ${api.state.pickupLng.toFixed(5)}${place ? ` · to ${place.name}` : ''}`
            : place
              ? `Choose pickup · to ${place.name}`
              : 'Search an address, use current location, or drag the map'}
        </Text>
        <TextInput
          accessibilityLabel="Landmark note"
          testID="v2-landmark"
          value={api.state.landmark}
          onChangeText={(note) => api.dispatch({ type: 'setLandmark', note })}
          placeholder="Landmark note (optional)"
          placeholderTextColor={v2Color.textTertiary}
          style={styles.input}
        />
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Confirm pickup"
          testID="v2-confirm-pickup"
          onPress={() => api.dispatch({ type: 'confirmPickup' })}
        />
      </View>
    </View>
  );
}

function DesktopChoose({ api }: { api: V2Api }) {
  const quote = activeQuote(api.state);
  const place = api.places.find((item) => item.id === api.state.placeId);
  const minutes = place ? rideMinutes(place.distanceM) : 20;
  const routeCopy =
    api.routeKind === 'road'
      ? 'Route follows the roads'
      : api.routeKind === 'straight'
        ? 'Straight line. Road routing was unavailable.'
        : 'Drawing the route…';
  return (
    <View style={styles.panel} testID="v2-screen-choose">
      <ScrollView contentContainerStyle={styles.body}>
        <Step label="Step 3 of 6" />
        <Text style={styles.heading}>Set your cash offer</Text>
        <Text style={styles.lead}>
          Riders can accept or counter your offer. Pay cash on arrival.
        </Text>
        {(
          [
            ['drop', 'DROP keke', `About ${minutes} min · your offer`],
            ['shared', 'Shared keke', 'Rider may already have passengers'],
          ] as const
        ).map(([id, name, detail]) => {
          const on = api.state.tier === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              testID={`v2-tier-${id}`}
              onPress={() => api.dispatch({ type: 'setTier', tier: id })}
              style={[styles.option, on && styles.optionOn]}
            >
              <View style={styles.rowCopy}>
                <Text style={fontStyle('headline', 'semibold')}>{name}</Text>
                <Text style={styles.meta}>{detail}</Text>
              </View>
              <Text style={fontStyle('price', 'semibold')}>
                {fareLabel(tierPrice(api.state, id))}
              </Text>
            </Pressable>
          );
        })}
        <View style={styles.stepper}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease fare by 50 naira"
            testID="v2-fare-minus"
            onPress={() => api.dispatch({ type: 'stepFare', direction: -1 })}
            style={styles.stepBtn}
          >
            <Text style={fontStyle('title', 'medium')}>−</Text>
          </Pressable>
          <Text testID="v2-fare" style={styles.fare}>
            {fareLabel(api.state.offerKobo)}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase fare by 50 naira"
            testID="v2-fare-plus"
            onPress={() => api.dispatch({ type: 'stepFare', direction: 1 })}
            style={styles.stepBtn}
          >
            <Text style={fontStyle('title', 'medium')}>+</Text>
          </Pressable>
        </View>
        <Text style={styles.meta}>
          {quote
            ? `Riders usually take ${fareLabel(quote.suggestedLowKobo)}–${fareLabel(quote.suggestedHighKobo)}`
            : 'Set a destination to see the suggested range.'}
        </Text>
        <Text testID="v2-route-kind" style={styles.meta}>
          {routeCopy}
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="v2-cash-row"
          onPress={() => api.dispatch({ type: 'sheet', sheet: 'cash' })}
          style={styles.cash}
        >
          <Text style={fontStyle('body', 'semibold')}>Cash</Text>
          <Text style={styles.meta}>Pay the rider on arrival</Text>
        </Pressable>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Find a keke"
          testID="v2-request"
          onPress={() => api.dispatch({ type: 'request' })}
        />
      </View>
    </View>
  );
}

function DesktopSchedule({ api }: { api: V2Api }) {
  const days = useMemo(() => dayChoices(), []);
  return (
    <View style={styles.panel} testID="v2-screen-schedule">
      <ScrollView contentContainerStyle={styles.body}>
        <Step label="Schedule" />
        <Text style={styles.heading}>Pick a time</Text>
        <Text style={styles.lead}>Choose when you want your keke to arrive.</Text>
        <View style={styles.pair}>
          {(['pickup', 'dropoff'] as const).map((when) => {
            const on = api.state.schedule.when === when;
            return (
              <Pressable
                key={when}
                accessibilityRole="button"
                testID={`v2-when-${when}`}
                onPress={() => api.dispatch({ type: 'setSchedule', patch: { when } })}
                style={[styles.choice, on && styles.choiceInk]}
              >
                <Text style={fontStyle('label', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                  {when === 'pickup' ? 'Pickup at' : 'Drop-off by'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.section}>Day</Text>
        <View style={styles.wrap}>
          {days.map((day, index) => (
            <Pressable
              key={day}
              testID={`v2-day-${index}`}
              onPress={() => api.dispatch({ type: 'setSchedule', patch: { dayIndex: index } })}
              style={[styles.chip, api.state.schedule.dayIndex === index && styles.chipOn]}
            >
              <Text
                style={fontStyle(
                  'label',
                  'semibold',
                  api.state.schedule.dayIndex === index ? v2Color.onInk : v2Color.text,
                )}
              >
                {day}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.section}>Hour</Text>
        <View style={styles.wrap}>
          {[8, 9, 10, 11, 12].map((hour) => (
            <Pressable
              key={hour}
              testID={`v2-hour-${hour}`}
              onPress={() => api.dispatch({ type: 'setSchedule', patch: { hour } })}
              style={[styles.chip, api.state.schedule.hour === hour && styles.chipOn]}
            >
              <Text
                style={fontStyle(
                  'label',
                  'semibold',
                  api.state.schedule.hour === hour ? v2Color.onInk : v2Color.text,
                )}
              >
                {hour}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Next"
          testID="v2-schedule-next"
          onPress={() => api.dispatch({ type: 'confirmSchedule' })}
        />
      </View>
    </View>
  );
}

function DesktopFinding({ api }: { api: V2Api }) {
  const dispatch = api.dispatch;
  useEffect(() => {
    const timer = setTimeout(() => dispatch({ type: 'showOffers' }), 2800);
    return () => clearTimeout(timer);
  }, [dispatch]);
  return (
    <View style={styles.panel} testID="v2-screen-finding">
      <View style={styles.body}>
        <Step label="Step 4 of 6" />
        <Text style={styles.heading}>Finding riders</Text>
        <Text style={styles.lead}>Sending your fare offer to nearby keke riders.</Text>
        <Text style={styles.meta}>Your offer {fareLabel(api.state.offerKobo)} cash</Text>
      </View>
      <View style={styles.footer}>
        <PrimaryButton
          label="View offers"
          testID="v2-see-offers"
          onPress={() => api.dispatch({ type: 'showOffers' })}
        />
      </View>
    </View>
  );
}

function DesktopOffers({ api }: { api: V2Api }) {
  const offers = visibleOffers(api.state);
  return (
    <View style={styles.panel} testID="v2-screen-offers">
      <ScrollView contentContainerStyle={styles.body}>
        <Step label="Step 5 of 6" />
        <Text style={styles.heading}>Rider offers</Text>
        <Text style={styles.lead}>Choose a rider to confirm your trip.</Text>
        {offers.length === 0 ? (
          <PrimaryButton
            label="Change the fare"
            testID="v2-revise"
            onPress={() => api.dispatch({ type: 'reviseFare' })}
          />
        ) : null}
        {offers.map((offer) => (
          <View key={offer.id} style={styles.option} testID={`v2-offer-${offer.id}`}>
            <View style={styles.rowCopy}>
              <Text style={fontStyle('headline', 'semibold')}>{offer.name}</Text>
              <Text style={styles.meta}>
                {offer.rating.toFixed(2)} · {offer.plate} · {offer.etaMin} min
              </Text>
              <Text style={styles.meta}>
                {offer.kind === 'accept' ? 'Accepts your fare' : 'Counter offer'}
              </Text>
            </View>
            <View style={styles.offerSide}>
              <Text style={fontStyle('headline', 'semibold')}>{fareLabel(offer.amountKobo)}</Text>
              <Pressable
                accessibilityRole="button"
                testID={`v2-accept-${offer.id}`}
                onPress={() => api.dispatch({ type: 'acceptOffer', id: offer.id })}
                style={styles.accept}
              >
                <Text style={fontStyle('label', 'semibold', v2Color.onInk)}>Accept</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                testID={`v2-decline-${offer.id}`}
                onPress={() => api.dispatch({ type: 'declineOffer', id: offer.id })}
              >
                <Text style={fontStyle('caption', 'medium', v2Color.textSecondary)}>Pass</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function DesktopTrip({ api }: { api: V2Api }) {
  const offer = selectedOffer(api.state);
  const fare = api.state.agreedKobo ?? api.state.offerKobo;
  const title =
    api.state.tripPhase === 'arriving'
      ? 'Rider assigned'
      : api.state.tripPhase === 'ontrip'
        ? 'On the trip'
        : 'Pay cash';
  return (
    <View style={styles.panel} testID="v2-screen-trip">
      <ScrollView contentContainerStyle={styles.body}>
        <Step label="Step 6 of 6" />
        <Text style={styles.heading}>{title}</Text>
        <Text style={styles.lead}>Your rider is matched and your fare is locked.</Text>
        <View style={styles.option}>
          <View style={styles.rowCopy}>
            <Text style={fontStyle('headline', 'medium')}>{offer?.name ?? 'Your rider'}</Text>
            <Text style={styles.meta}>
              {offer?.colour ?? 'Yellow'} keke · {offer?.plate ?? 'KJA-482-AA'}
            </Text>
          </View>
          <Text style={fontStyle('headline', 'medium')}>{fareLabel(fare)}</Text>
        </View>
        <Text style={styles.section}>Boarding PIN</Text>
        <Text testID="v2-pin" style={styles.pin}>
          {BOARDING_PIN.split('').join(' ')}
        </Text>
        <Text style={styles.meta}>Show this PIN to your rider before starting the trip.</Text>
        <View style={styles.pair}>
          <Pressable
            accessibilityRole="button"
            testID="v2-call"
            onPress={() => api.dispatch({ type: 'sheet', sheet: 'call' })}
            style={styles.choice}
          >
            <Text style={fontStyle('label', 'semibold')}>Call</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            testID="v2-share"
            onPress={() => api.dispatch({ type: 'sheet', sheet: 'share' })}
            style={styles.choice}
          >
            <Text style={fontStyle('label', 'semibold')}>Share</Text>
          </Pressable>
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {api.state.tripPhase === 'arriving' ? (
          <PrimaryButton
            label="I've met the keke"
            testID="v2-boarded"
            onPress={() => api.dispatch({ type: 'boarded' })}
          />
        ) : null}
        {api.state.tripPhase === 'ontrip' ? (
          <PrimaryButton
            label="End trip"
            testID="v2-end"
            onPress={() => api.dispatch({ type: 'endTrip' })}
          />
        ) : null}
        {api.state.tripPhase === 'cash' ? (
          <PrimaryButton
            label="Confirm cash paid"
            testID="v2-paid"
            onPress={() => api.dispatch({ type: 'paid' })}
          />
        ) : null}
      </View>
    </View>
  );
}

function DesktopRate({ api }: { api: V2Api }) {
  const offer = selectedOffer(api.state);
  return (
    <View style={styles.panel} testID="v2-screen-rate">
      <ScrollView contentContainerStyle={styles.body}>
        <Step label="Trip complete" />
        <Text style={styles.heading}>How was the ride?</Text>
        <Text style={styles.lead}>{offer?.name ?? 'Your rider'} · Rate your experience</Text>
        <View style={styles.stars}>
          {([1, 2, 3, 4, 5] as const).map((star) => (
            <Pressable
              key={star}
              accessibilityRole="button"
              accessibilityLabel={`${star} star`}
              testID={`v2-star-${star}`}
              onPress={() => api.dispatch({ type: 'setStars', stars: star })}
              style={styles.star}
            >
              <StarIcon on={star <= api.state.stars} />
            </Pressable>
          ))}
        </View>
        <View style={styles.wrap}>
          {ratingTags.map((tag) => {
            const on = api.state.tags.includes(tag);
            return (
              <Pressable
                key={tag}
                accessibilityRole="button"
                testID={`v2-tag-${tag}`}
                onPress={() => api.dispatch({ type: 'toggleTag', tag })}
                style={[styles.chip, on && styles.chipOn]}
              >
                <Text style={fontStyle('label', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                  {tag}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton
          label="Done"
          testID="v2-done"
          onPress={() => api.dispatch({ type: 'finish' })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, backgroundColor: v2Color.bg },
  body: { paddingHorizontal: 28, paddingTop: 24, paddingBottom: 20, gap: 10 },
  step: {
    fontFamily: v2Font.semibold,
    fontWeight: 'normal',
    fontSize: 12,
    letterSpacing: 0.2,
    color: v2Color.textSecondary,
  },
  heading: {
    fontFamily: v2Font.medium,
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.7,
    color: v2Color.text,
  },
  glassInputPill: {
    minHeight: 46,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 16, 16, 0.08)',
  },
  glassInputFocused: {
    borderColor: 'rgba(16, 16, 16, 0.28)',
  },
  pillInput: {
    flex: 1,
    ...fontStyle('body', 'regular'),
    paddingVertical: 8,
    borderWidth: 0,
    ...({ outlineWidth: 0, outlineStyle: 'none' } as object),
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineSuggestions: {
    borderRadius: v2Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    backgroundColor: v2Color.bg,
    paddingHorizontal: 10,
  },
  lead: { ...fontStyle('body', 'regular', v2Color.textSecondary) },
  meta: { ...fontStyle('caption', 'regular', v2Color.textSecondary) },
  section: { ...fontStyle('label', 'semibold'), marginTop: 8 },
  search: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: v2Color.line,
    backgroundColor: v2Color.canvas,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  input: {
    minHeight: v2Size.input,
    borderRadius: v2Radius.sm,
    borderWidth: 1,
    borderColor: v2Color.line,
    backgroundColor: v2Color.canvas,
    paddingHorizontal: 13,
    ...fontStyle('body', 'medium'),
  },
  pair: { flexDirection: 'row', gap: 10 },
  choice: {
    flex: 1,
    minHeight: 84,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: 16,
    justifyContent: 'center',
    gap: 4,
  },
  choiceInk: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: v2Color.line,
  },
  rowCopy: { flex: 1, gap: 2 },
  links: { flexDirection: 'row', gap: 16, marginTop: 8 },
  option: {
    minHeight: 88,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: v2Color.line,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optionOn: { borderColor: v2Color.accent, backgroundColor: v2Color.accentSoft },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fare: {
    fontFamily: v2Font.semibold,
    fontWeight: 'normal',
    fontSize: 28,
    letterSpacing: -0.8,
    color: v2Color.text,
  },
  cash: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: v2Color.line,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: v2Color.line,
    paddingHorizontal: 28,
    paddingVertical: 16,
    backgroundColor: v2Color.bg,
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
  offerSide: { alignItems: 'flex-end', gap: 6 },
  accept: {
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pin: {
    fontFamily: v2Font.semibold,
    fontWeight: 'normal',
    fontSize: 32,
    letterSpacing: 6,
    color: v2Color.text,
  },
  stars: { flexDirection: 'row', gap: 8 },
  star: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starOn: { backgroundColor: v2Color.ink, borderColor: v2Color.ink },
});

export const desktopPanelShadow = v2Shadow.card;
