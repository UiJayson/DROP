import { Feather } from './Feather';
import { BOARDING_PIN, ratingTags } from '@drop/shared';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';

import { GlassButton } from '../components/glassyui/glass-button';
import { GlassSurface } from '../components/glassyui/glass-surface';
import { useAppPrefs } from '../web/preferences';
import type { V2Api } from './api';
import { HomeBoard } from './HomeBoard';
import {
  CashIcon,
  Chevron,
  PrimaryButton,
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

const rideArt = require('../../assets/home/keke.webp');

export function HomeScreen({
  dispatch,
  onSheet,
  bottom,
  places,
  pickupArea,
  mode,
  zoneLabel,
}: V2Api) {
  const { palette, t } = useAppPrefs();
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
        <Text style={[styles.sub, { color: palette.textSecondary }]}>{pickupArea}</Text>
        <Text style={[styles.zoneMeta, { color: palette.textSecondary }]}>{zoneLabel}</Text>
        {mode === 'live' ? (
          <View style={styles.pair}>
            <Pressable
              accessibilityRole="button"
              testID="v2-home-safety"
              onPress={() => dispatch({ type: 'openSafety' })}
              style={[styles.searchPill, { backgroundColor: palette.fill }]}
            >
              <Text style={fontStyle('label', 'medium', palette.text)}>{t('home.safety')}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              testID="v2-home-notifications"
              onPress={() => dispatch({ type: 'openNotifications' })}
              style={[styles.searchPill, { backgroundColor: palette.fill }]}
            >
              <Text style={fontStyle('label', 'medium', palette.text)}>
                {t('home.notifications')}
              </Text>
            </Pressable>
          </View>
        ) : null}
        <HomeBoard dispatch={dispatch} />
        <Text style={[fontStyle('label', 'medium', palette.text), styles.block]}>
          {t('home.recent')}
        </Text>
        {recents.map((place) => (
          <Pressable
            key={place.id}
            accessibilityRole="button"
            testID={`v2-place-${place.id}`}
            onPress={() => dispatch({ type: 'pickPlace', id: place.id })}
            style={[styles.row, { borderBottomColor: palette.line }]}
          >
            <View style={[styles.dot, { backgroundColor: palette.ink }]} />
            <View style={styles.rowCopy}>
              <Text style={fontStyle('body', 'medium', palette.text)}>{place.name}</Text>
              <Text style={fontStyle('caption', 'light', palette.textSecondary)}>
                {place.detail}
              </Text>
            </View>
            <Text style={fontStyle('caption', 'regular', palette.textSecondary)}>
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
  onLocate,
  pickupSuggestions,
  searchStatus,
  onSelectPickupPlace,
}: V2Api) {
  const { palette, t } = useAppPrefs();
  const pickupRef = useRef<TextInputInstance | null>(null);
  const destRef = useRef<TextInputInstance | null>(null);
  const activeField = state.searchField;
  const showingPickup = activeField === 'pickup';
  const activeQuery = showingPickup ? state.pickupQuery : state.query;
  const activeMatches = showingPickup
    ? (pickupSuggestions ?? [])
    : state.query.trim()
      ? places
      : places.filter((place) => place.recent);

  return (
    <View pointerEvents="none" style={styles.fill}>
      <View
        pointerEvents="auto"
        style={[styles.floatCard, { backgroundColor: palette.bg, borderColor: palette.line }]}
      >
        <View style={styles.pinRail}>
          <View style={[styles.pinOutline, { borderColor: palette.ink }]} />
          <View style={styles.pinStem} />
          <Feather name="map-pin" size={12} color={palette.ink} strokeWidth={1.3} />
        </View>
        <View style={styles.locCopy}>
          <GlassSurface
            preset="subtle"
            elevation="none"
            style={[styles.glassInputPill, activeField === 'pickup' && styles.glassInputFocused]}
          >
            <Feather name="navigation" size={14} color={palette.textSecondary} />
            <TextInput
              ref={pickupRef}
              accessibilityLabel={t('search.pickupPlaceholder')}
              testID="v2-pickup-input"
              value={state.pickupQuery}
              onFocus={() => dispatch({ type: 'focusField', field: 'pickup' })}
              onChangeText={(query) => dispatch({ type: 'editPickupQuery', query })}
              placeholder={t('search.pickupPlaceholder')}
              placeholderTextColor={palette.textTertiary}
              style={[styles.pillInput, { color: palette.text }]}
            />
            {state.pickupQuery.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear pickup"
                testID="v2-clear-pickup"
                onPress={() => {
                  dispatch({ type: 'editPickupQuery', query: '' });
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
            style={[
              styles.glassInputPill,
              activeField === 'destination' && styles.glassInputFocused,
            ]}
          >
            <Feather name="search" size={14} color={palette.textSecondary} />
            <TextInput
              ref={destRef}
              accessibilityLabel={t('search.destination')}
              testID="v2-search-input"
              value={state.query}
              onFocus={() => dispatch({ type: 'focusField', field: 'destination' })}
              onChangeText={(query) => dispatch({ type: 'search', query })}
              placeholder={t('search.destPlaceholder')}
              placeholderTextColor={palette.textTertiary}
              style={[styles.pillInput, { color: palette.text }]}
            />
            {state.query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear destination"
                testID="v2-clear-destination"
                onPress={() => {
                  dispatch({ type: 'search', query: '' });
                  destRef.current?.focus();
                }}
                style={styles.clearBtn}
              >
                <Feather name="x" size={14} color={palette.textSecondary} />
              </Pressable>
            ) : null}
          </GlassSurface>
        </View>
      </View>
      <View pointerEvents="auto" style={styles.quickPills}>
        <GlassButton
          label={t('search.currentLocation')}
          icon={<Feather name="crosshair" size={13} color={palette.ink} />}
          testID="v2-pill-current-location"
          onPress={() => onLocate?.()}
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
            dispatch({ type: 'focusField', field: 'pickup' });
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
            dispatch({ type: 'focusField', field: 'destination' });
            destRef.current?.focus();
          }}
        />
      </View>
      <View pointerEvents="none" style={styles.end}>
        <Sheet testID="v2-screen-search" onLayout={onSheet}>
          <Text style={fontStyle('label', 'medium', palette.textSecondary)}>
            {searchStatus === 'loading'
              ? t('search.searching')
              : showingPickup
                ? state.pickupQuery.trim()
                  ? t('search.pickupSuggestions')
                  : t('search.enterPickup')
                : state.query.trim()
                  ? t('search.suggestions')
                  : t('search.recentPlaces')}
          </Text>
          {activeMatches.length === 0 && searchStatus !== 'loading' ? (
            <Text style={[styles.sub, { color: palette.textSecondary }]}>
              {activeQuery.trim().length >= 2
                ? t('search.noMatches')
                : showingPickup
                  ? t('search.pickupHint')
                  : t('search.destHint')}
            </Text>
          ) : null}
          {activeMatches.map((place) => (
            <Pressable
              key={place.id}
              accessibilityRole="button"
              testID={`v2-place-${place.id}`}
              onPress={() => {
                if (showingPickup) {
                  if (onSelectPickupPlace) {
                    onSelectPickupPlace(place);
                  } else {
                    dispatch({
                      type: 'pickPickup',
                      lat: place.lat,
                      lng: place.lng,
                      label: place.name,
                    });
                  }
                  destRef.current?.focus();
                } else {
                  dispatch({ type: 'pickPlace', id: place.id });
                }
              }}
              style={styles.row}
            >
              <View style={[styles.placeIconWrap, place.restricted && styles.dotOff]}>
                <Feather name="map-pin" size={14} color={v2Color.ink} />
              </View>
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
  onLocate,
  pickupSuggestions,
  searchStatus,
  onSelectPickupPlace,
}: V2Api) {
  const [editingPickup, setEditingPickup] = useState(false);
  const pickupRef = useRef<TextInputInstance | null>(null);
  const place = places.find((item) => item.id === state.placeId);
  const suggestions =
    editingPickup && state.pickupQuery.trim().length >= 2
      ? (pickupSuggestions ?? []).slice(0, 5)
      : [];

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
        <GlassSurface
          preset="subtle"
          elevation="none"
          style={[
            styles.glassInputPill,
            styles.pickupSearchPill,
            editingPickup && styles.glassInputFocused,
          ]}
        >
          <Feather name="map-pin" size={15} color={v2Color.ink} />
          <TextInput
            ref={pickupRef}
            accessibilityLabel="Pickup address"
            testID="v2-pickup-input"
            value={state.pickupQuery}
            onFocus={() => setEditingPickup(true)}
            onChangeText={(query) => {
              setEditingPickup(true);
              dispatch({ type: 'editPickupQuery', query });
            }}
            placeholder="Enter pickup address"
            placeholderTextColor={v2Color.textTertiary}
            style={styles.pillInput}
          />
          {state.pickupQuery.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear pickup"
              testID="v2-clear-pickup"
              onPress={() => {
                setEditingPickup(true);
                dispatch({ type: 'editPickupQuery', query: '' });
                pickupRef.current?.focus();
              }}
              style={styles.clearBtn}
            >
              <Feather name="x" size={14} color={v2Color.textSecondary} />
            </Pressable>
          ) : null}
        </GlassSurface>
        {editingPickup && searchStatus === 'loading' ? (
          <Text style={[styles.sub, { marginTop: 6 }]}>Searching…</Text>
        ) : null}
        {suggestions.length > 0 ? (
          <View style={styles.inlineSuggestions} testID="v2-pickup-suggestions">
            {suggestions.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                testID={`v2-pickup-option-${item.id}`}
                onPress={() => {
                  if (onSelectPickupPlace) {
                    onSelectPickupPlace(item);
                  } else {
                    dispatch({
                      type: 'pickPickup',
                      lat: item.lat,
                      lng: item.lng,
                      label: item.name,
                    });
                  }
                  setEditingPickup(false);
                  pickupRef.current?.blur();
                }}
                style={styles.row}
              >
                <View style={styles.placeIconWrap}>
                  <Feather name="map-pin" size={13} color={v2Color.ink} />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={fontStyle('body', 'medium')}>{item.name}</Text>
                  <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                    {item.detail}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={styles.inlinePills}>
          <GlassButton
            label="Current location"
            icon={<Feather name="crosshair" size={13} color={v2Color.ink} />}
            testID="v2-pill-current-location"
            onPress={() => {
              setEditingPickup(true);
              onLocate?.();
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
            onPress={() => dispatch({ type: 'openSearch' })}
          />
        </View>
        <View style={styles.addressRow}>
          <View style={styles.addressPin}>
            <Feather name="map-pin" size={14} color={v2Color.onInk} />
          </View>
          <Text
            testID="v2-pickup-coord"
            style={fontStyle('caption', 'regular', v2Color.textSecondary)}
          >
            {state.pickupSet
              ? `${state.pickupLat.toFixed(5)}, ${state.pickupLng.toFixed(5)}${place ? ` · to ${place.name}` : ''}`
              : place
                ? `Choose pickup · to ${place.name}`
                : 'Search an address, use current location, or drag the map'}
          </Text>
        </View>
        <TextInput
          accessibilityLabel="Landmark note"
          testID="v2-landmark"
          value={state.landmark}
          onChangeText={(note) => dispatch({ type: 'setLandmark', note })}
          placeholder="Landmark note (optional)"
          placeholderTextColor={v2Color.textTertiary}
          style={[styles.field, { marginTop: 8, height: 42 }]}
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
                <Image
                  accessibilityIgnoresInvertColors
                  source={rideArt}
                  style={styles.optionKeke}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.rowCopy}>
                <Text style={fontStyle('headline', 'semibold')}>{tier.name}</Text>
                <Text style={fontStyle('caption', 'regular', v2Color.textSecondary)}>
                  {tier.detail}
                </Text>
              </View>
              <View style={styles.optionPrice}>
                <Text style={fontStyle('headline', 'semibold')}>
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

export function ScheduleScreen({ state, dispatch, onSheet, bottom, places }: V2Api) {
  const { palette, t } = useAppPrefs();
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
              label={t('schedule.next')}
              testID="v2-schedule-next"
              onPress={() => dispatch({ type: 'confirmSchedule' })}
            />
          </View>
        }
      >
        <Text
          style={[fontStyle('title', 'medium', palette.text), styles.center, styles.scheduleTitle]}
        >
          {t('schedule.title')}
        </Text>
        <Text style={[styles.scheduleLead, styles.center, { color: palette.textSecondary }]}>
          {t('schedule.lead')}
        </Text>
        <View style={[styles.segment, { backgroundColor: palette.fill }]}>
          {(['pickup', 'dropoff'] as const).map((when) => {
            const on = state.schedule.when === when;
            return (
              <Pressable
                key={when}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                testID={`v2-when-${when}`}
                onPress={() => dispatch({ type: 'setSchedule', patch: { when } })}
                style={[styles.segmentItem, on && { backgroundColor: palette.ink }]}
              >
                <Text
                  style={fontStyle('label', 'medium', on ? palette.onInk : palette.text)}
                >
                  {when === 'pickup' ? t('schedule.pickupAt') : t('schedule.dropoffBy')}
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
            style={styles.wheelDay}
            items={days}
            value={days[state.schedule.dayIndex] ?? 'Today'}
            onChange={(label) =>
              dispatch({
                type: 'setSchedule',
                patch: { dayIndex: Math.max(0, days.indexOf(label)) },
              })
            }
          />
          <View style={styles.timeGroup}>
            <Wheel
              band={false}
              testID="v2-hour"
              style={styles.wheelNum}
              items={hourChoices}
              value={String(state.schedule.hour)}
              onChange={(label) =>
                dispatch({ type: 'setSchedule', patch: { hour: Number(label) } })
              }
            />
            <Text style={styles.timeColon}>:</Text>
            <Wheel
              band={false}
              testID="v2-minute"
              style={styles.wheelNum}
              items={minuteChoices}
              value={String(state.schedule.minute).padStart(2, '0')}
              onChange={(label) =>
                dispatch({ type: 'setSchedule', patch: { minute: Number(label) } })
              }
            />
            <Wheel
              band={false}
              testID="v2-period"
              style={styles.wheelPeriod}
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
        <Text style={[fontStyle('title', 'medium'), styles.center]}>Finding riders</Text>
        <Text style={[styles.sub, styles.center]}>Asking nearby keke riders.</Text>
        <View style={[styles.footerPad, { paddingBottom: bottom }]}>
          {mode === 'demo' ? (
            <PrimaryButton
              label="View offers"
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
        <Text style={[fontStyle('title', 'medium'), styles.center]}>Offers</Text>
        <Text style={[styles.sub, styles.center]}>Offers from nearby riders.</Text>
        {offers.length === 0 ? (
          <View style={{ paddingBottom: bottom }}>
            <Text style={[styles.sub, styles.center]}>No open offers left.</Text>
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
    name: riderName ?? 'Your rider',
    plate: riderPlate ?? 'Check the plate',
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
          {pinLocked
            ? 'This boarding PIN is locked after three failed tries. Contact DROP support to unlock it.'
            : 'Show this PIN to your rider before the trip starts.'}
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
              label="I've met the keke"
              testID="v2-boarded"
              onPress={() => dispatch({ type: 'boarded' })}
            />
          ) : null}
          {mode === 'demo' && state.tripPhase === 'ontrip' ? (
            <PrimaryButton
              label="End trip"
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
                Pay {fareLabel(fare)} cash directly to your rider.
              </Text>
              <PrimaryButton
                label={mode === 'demo' ? 'Confirm cash paid' : 'Done'}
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
        {alreadyRated
          ? 'You already rated this trip.'
          : `${offer?.name ?? 'Your rider'} · Rate your ride experience`}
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
  sub: { ...fontStyle('body', 'regular', v2Color.textSecondary), marginTop: 2, marginBottom: 6 },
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
  pinRail: { width: 12, alignItems: 'center', paddingTop: 18, paddingBottom: 18 },
  pinStem: {
    width: 1,
    flex: 1,
    minHeight: 20,
    backgroundColor: 'rgba(16, 16, 16, 0.16)',
    marginVertical: 4,
  },
  locCopy: { flex: 1, gap: 10 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  pinOutline: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.35,
    borderColor: v2Color.ink,
    backgroundColor: 'transparent',
  },
  pinBlack: { width: 8, height: 8, borderRadius: 4, backgroundColor: v2Color.ink },
  pinAccent: { width: 10, height: 10, borderRadius: 5, backgroundColor: v2Color.accent },
  zoneMeta: {
    ...fontStyle('caption', 'regular', v2Color.textSecondary),
    marginBottom: 6,
  },
  placeIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: v2Color.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassInputPill: {
    minHeight: 44,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 16, 16, 0.08)',
  },
  pickupSearchPill: {
    marginTop: 8,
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
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPills: {
    marginTop: 10,
    marginHorizontal: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inlinePills: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inlineSuggestions: {
    marginTop: 6,
    borderRadius: v2Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Color.line,
    backgroundColor: v2Color.bg,
    paddingHorizontal: 10,
  },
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
    marginTop: 4,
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
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionKeke: { width: 60, height: 60 },
  optionPrice: { alignItems: 'flex-end', gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: { ...fontStyle('caption', 'semibold', v2Color.onInk) },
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
  addressPinText: { ...fontStyle('caption', 'bold', v2Color.onInk) },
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
  wheels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 20,
    position: 'relative',
    paddingHorizontal: 12,
  },
  wheelDay: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 110 },
  timeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 2,
  },
  wheelNum: { flexGrow: 0, flexShrink: 0, flexBasis: 42, width: 42 },
  wheelPeriod: { flexGrow: 0, flexShrink: 0, flexBasis: 46, width: 46, marginLeft: 4 },
  timeColon: {
    ...fontStyle('headline', 'medium', v2Color.ink),
    width: 10,
    textAlign: 'center',
    paddingBottom: 2,
  },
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
