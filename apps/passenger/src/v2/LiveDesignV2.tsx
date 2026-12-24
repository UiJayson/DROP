import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_500Medium } from '@expo-google-fonts/bricolage-grotesque/500Medium';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import {
  FARE_STEP_KOBO,
  activeZoneSummary,
  callUrl,
  canonicalPickup,
  canonicalPlaces,
  etaMinutes,
  formatNaira,
  readSupportPhone,
  shareTripUrl,
  tripZoneProblem,
  type LiveOffer,
  type Place,
  type PrototypeOffer,
} from '@drop/shared';
import { createTripShare, submitTripRating } from '@drop/api-client';
import { useFonts } from 'expo-font';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '../account';
import { useBooking } from '../booking';
import { liveTripActionState } from '../live-trip-actions';
import { readDeviceFix } from '../map/location';
import { PassengerSession } from '../session';
import { RiderScreen } from './AccountScreens';
import {
  LiveAccountScreen,
  LiveEditProfileScreen,
  LiveNotificationsScreen,
  LiveReportScreen,
  LiveSafetyScreen,
  LiveTripsScreen,
} from './LiveAccountScreens';
import { GoogleMapsRoot } from './GoogleMapsRoot';
import { MapStage } from './MapStage';
import type { V2MapHandle } from './MapStage.types';
import {
  ChooseScreen,
  FindingScreen,
  HomeScreen,
  OffersScreen,
  PickupScreen,
  RateScreen,
  ScheduleScreen,
  SearchScreen,
  TripScreen,
} from './RideScreens';
import type { RouteKind, V2Api } from './api';
import { BackIcon, CircleButton, LocateIcon, ModalSheet, NoticeBanner } from './chrome';
import { initialV2State, showsMap, v2Reducer, type V2Action, type V2State } from './flow';
import { v2Color, v2Font, v2Shadow } from './tokens';

function livePlaces(bookingPlaces: { id: string; name: string; detail: string }[]): Place[] {
  const extras = bookingPlaces
    .filter((place) => !canonicalPlaces.some((item) => item.id === place.id))
    .map((place) => ({
      id: place.id,
      name: place.name,
      detail: place.detail,
      distanceM: 0,
      lat: canonicalPickup.lat,
      lng: canonicalPickup.lng,
      recent: true,
      restricted: false,
    }));
  return extras.length > 0 ? [...canonicalPlaces, ...extras] : [...canonicalPlaces];
}

function toPrototypeOffer(offer: LiveOffer): PrototypeOffer {
  return {
    id: offer.id,
    name: offer.name,
    rating: offer.rating,
    rides: offer.rides,
    plate: offer.plate,
    colour: offer.colour,
    etaMin: etaMinutes(offer.etaS),
    dropoffMin: 0,
    seats: offer.seats,
    amountKobo: offer.amountKobo,
    kind: offer.kind,
  };
}

export function LiveDesignV2() {
  const [ready] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
  });
  if (!ready) {
    return <View style={styles.boot} />;
  }
  return (
    <SafeAreaProvider>
      <GoogleMapsRoot>
        <PassengerSession unified>
          <LiveShell />
        </PassengerSession>
      </GoogleMapsRoot>
    </SafeAreaProvider>
  );
}

function LiveShell() {
  const booking = useBooking();
  const account = useAccount();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [state, dispatch] = useReducer(v2Reducer, undefined, () => ({
    ...initialV2State(),
    route: 'home' as const,
    past: [],
  }));
  const [sheetHeight, setSheetHeight] = useState(Math.round(height * 0.46));
  const [routeKind, setRouteKind] = useState<RouteKind>('none');
  const mapRef = useRef<V2MapHandle | null>(null);
  const places = useMemo(() => livePlaces(booking.results), [booking.results]);
  const liveOffers = booking.offers
    .filter((offer) => offer.status === 'open' && !state.hiddenOfferIds.includes(offer.id))
    .map(toPrototypeOffer);

  useEffect(() => {
    if (!booking.pickupPoint) {
      return;
    }
    dispatch({
      type: 'setPickup',
      lat: booking.pickupPoint.lat,
      lng: booking.pickupPoint.lng,
    });
  }, [booking.pickupPoint]);

  useEffect(() => {
    if (booking.chosen || booking.trip) {
      dispatch({
        type: 'hydrate',
        patch: {
          route: booking.trip?.status === 'completed' ? 'rate' : 'trip',
          offerId: booking.chosen?.offerId ?? booking.trip?.tripId ?? 'live',
          agreedKobo: booking.trip?.agreedFareKobo ?? booking.chosen?.agreedFareKobo ?? null,
          tripPhase:
            booking.trip?.status === 'in_progress'
              ? 'ontrip'
              : booking.trip?.status === 'completed'
                ? 'cash'
                : 'arriving',
        },
      });
      return;
    }
    if (booking.requestId) {
      dispatch({
        type: 'hydrate',
        patch: { route: liveOffers.length > 0 ? 'offers' : 'finding' },
      });
    }
  }, [booking.chosen, booking.requestId, booking.trip, liveOffers.length]);

  const liveState: V2State = {
    ...state,
    pickupLat: booking.pickupPoint?.lat ?? state.pickupLat,
    pickupLng: booking.pickupPoint?.lng ?? state.pickupLng,
    offerKobo: state.fareTouched
      ? state.offerKobo
      : (booking.quote?.midpointKobo ?? state.offerKobo),
    placeId: booking.destination?.id ?? state.placeId,
  };

  async function onAction(action: V2Action) {
    if (action.type === 'search') {
      booking.setQuery(action.query);
      dispatch(action);
      return;
    }
    if (action.type === 'pickPlace') {
      const known = canonicalPlaces.find((item) => item.id === action.id);
      if (known?.restricted) {
        dispatch({
          type: 'notice',
          message: 'Keke does not run to that point. Pick somewhere in the live service area.',
        });
        return;
      }
      const quote = await booking.pick(action.id);
      if (!quote) {
        dispatch({ type: 'notice', message: booking.error ?? 'Could not price this trip.' });
        return;
      }
      dispatch({
        type: 'hydrate',
        patch: {
          route: state.schedule.pending ? 'schedule' : 'pickup',
          stack: [...state.stack, state.route],
          placeId: action.id,
          query: booking.destination?.name ?? known?.name ?? state.query,
          offerKobo: quote.midpointKobo,
          fareTouched: false,
        },
      });
      return;
    }
    if (action.type === 'setPickup') {
      const problem = tripZoneProblem(action, action, booking.zones);
      if (problem) {
        dispatch({ type: 'notice', message: problem });
        return;
      }
      booking.setPickupPoint(action);
      dispatch(action);
      return;
    }
    if (action.type === 'confirmPickup') {
      booking.confirmSamplePickup();
      dispatch(action);
      return;
    }
    if (action.type === 'stepFare') {
      const minKobo = booking.quote?.minKobo ?? 30_000;
      const next = liveState.offerKobo + action.direction * FARE_STEP_KOBO;
      if (next < minKobo) {
        dispatch({
          type: 'notice',
          message: `The lowest fare for this trip is ${formatNaira(minKobo)}.`,
        });
        return;
      }
      dispatch({ type: 'hydrate', patch: { offerKobo: next, fareTouched: true, notice: null } });
      return;
    }
    if (action.type === 'confirmSchedule') {
      dispatch({
        type: 'notice',
        message: 'Scheduled rides are not live yet. Confirm pickup and request a keke now.',
      });
      dispatch({
        type: 'hydrate',
        patch: {
          route: state.placeId ? 'pickup' : 'search',
          schedule: { ...state.schedule, active: true, pending: false },
        },
      });
      return;
    }
    if (action.type === 'request') {
      const ok = await booking.requestDrop(liveState.offerKobo, liveState.landmark);
      if (!ok) {
        dispatch({ type: 'notice', message: booking.error ?? 'Could not request a keke.' });
        return;
      }
      dispatch({
        type: 'hydrate',
        patch: { route: 'finding', stack: [...state.stack, state.route] },
      });
      return;
    }
    if (action.type === 'acceptOffer') {
      const ok = await booking.select(action.id);
      if (!ok) {
        dispatch({
          type: 'notice',
          message: booking.error ?? 'That offer is no longer available.',
        });
      }
      return;
    }
    if (action.type === 'reviseFare' || action.type === 'back') {
      if (booking.trip && (action.type === 'reviseFare' || state.route === 'trip')) {
        const error = await booking.cancelLive(
          'Changed my mind',
          booking.trip.status === 'in_progress',
        );
        if (error) {
          dispatch({ type: 'notice', message: error });
          return;
        }
        booking.clearTrip();
        dispatch({ type: 'tab', tab: 'home' });
        return;
      }
      if (booking.requestId && (state.route === 'finding' || state.route === 'offers')) {
        const cancelled = await booking.cancel();
        if (!cancelled) {
          dispatch({
            type: 'notice',
            message: booking.error ?? 'Could not cancel this request.',
          });
          return;
        }
        dispatch({ type: 'hydrate', patch: { route: 'choose' } });
        return;
      }
    }
    const tripActions = liveTripActionState({
      status: booking.trip?.status ?? null,
      pinLocked: booking.trip?.pinLocked ?? false,
      riderPhone: booking.trip?.riderPhone ?? null,
      alreadyRated: booking.trip?.alreadyRated ?? false,
      supportPhone: readSupportPhone(process.env.EXPO_PUBLIC_DROP_SUPPORT_PHONE),
    });
    if (action.type === 'paid') {
      if (booking.trip?.status !== 'completed') {
        dispatch({
          type: 'notice',
          message: 'Wait for the rider to complete the trip before rating.',
        });
        return;
      }
      dispatch({ type: 'hydrate', patch: { route: 'rate', tripPhase: 'cash' } });
      return;
    }
    if (action.type === 'finish') {
      const tripId = booking.trip?.tripId;
      if (tripId && state.stars >= 1 && tripActions.canRate) {
        try {
          const client = account?.client;
          if (!client) {
            dispatch({ type: 'notice', message: 'Sign in to save this rating.' });
            return;
          }
          await submitTripRating(client, tripId, state.stars, state.tags);
        } catch (error) {
          dispatch({
            type: 'notice',
            message: error instanceof Error ? error.message : 'Could not save this rating.',
          });
          return;
        }
      }
      booking.clearTrip();
      dispatch({ type: 'tab', tab: 'home' });
      return;
    }
    if (action.type === 'sheet' && action.sheet === 'call') {
      const phone = booking.trip?.riderPhone ?? null;
      const url = callUrl(phone);
      if (!url) {
        const support = readSupportPhone(process.env.EXPO_PUBLIC_DROP_SUPPORT_PHONE);
        dispatch({
          type: 'notice',
          message: support
            ? `The rider phone is unavailable. Call DROP support on ${support}.`
            : 'The rider phone is unavailable, and a DROP support number is not configured.',
        });
        return;
      }
      const opened = await Linking.openURL(url).then(
        () => true,
        () => false,
      );
      dispatch({
        type: 'notice',
        message: opened
          ? 'Opening your phone app to call the assigned rider.'
          : `Could not open the phone app. Call ${phone} yourself.`,
      });
      return;
    }
    if (action.type === 'sheet' && action.sheet === 'share') {
      const tripId = booking.trip?.tripId;
      const client = account?.client;
      if (!tripId || !client || !tripActions.canShare) {
        dispatch({ type: 'notice', message: 'A live trip is required to share.' });
        return;
      }
      try {
        const share = await createTripShare(client, tripId);
        const origin =
          typeof globalThis.location?.origin === 'string' ? globalThis.location.origin : '';
        const url = shareTripUrl(origin, share.token);
        if (url && globalThis.navigator?.clipboard?.writeText) {
          await globalThis.navigator.clipboard.writeText(url);
        }
        dispatch({
          type: 'notice',
          message: url
            ? `Share link copied. It expires at ${share.expiresAt}.`
            : `Share token created. It expires at ${share.expiresAt}.`,
        });
      } catch (error) {
        dispatch({
          type: 'notice',
          message: error instanceof Error ? error.message : 'Could not create a share link.',
        });
      }
      return;
    }
    if (action.type === 'signOut') {
      account?.signOut();
      return;
    }
    if (action.type === 'openRider') {
      dispatch({
        type: 'notice',
        message: 'Rider work stays in the rider app. This passenger view does not go online.',
      });
      return;
    }
    dispatch(action);
  }

  const mapped = showsMap(liveState.route);
  const rooted =
    liveState.route === 'home' || liveState.route === 'trips' || liveState.route === 'account';
  const showBack = !rooted && liveState.stack.length > 0;
  const frame = Math.min(width, 440);
  const dropoff = booking.dropoffPoint;
  const showRoute =
    Boolean(dropoff) &&
    (liveState.route === 'choose' ||
      liveState.route === 'schedule' ||
      liveState.route === 'finding' ||
      liveState.route === 'offers' ||
      liveState.route === 'trip');
  const api: V2Api = {
    state: liveState,
    dispatch: (action) => {
      void onAction(action);
    },
    routeKind,
    onSheet: setSheetHeight,
    top: Math.max(insets.top, 12),
    bottom: Math.max(insets.bottom, 12),
    mode: 'live',
    places,
    pickupTitle: booking.pickupLabel || canonicalPickup.title,
    pickupArea: canonicalPickup.area,
    pin: booking.trip?.pin || booking.chosen?.pin || null,
    zoneLabel: activeZoneSummary(),
    quote: booking.quote,
    liveOffers,
    riderName: booking.trip?.riderName ?? booking.chosen?.offer.name ?? null,
    riderPlate: booking.trip?.plate ?? booking.chosen?.offer.plate ?? null,
    riderColour: booking.trip?.colour ?? booking.chosen?.offer.colour ?? null,
    pinLocked: booking.trip?.pinLocked ?? false,
    riderPhone: booking.trip?.riderPhone ?? null,
    tripId: booking.trip?.tripId ?? booking.chosen?.tripId ?? null,
    alreadyRated: booking.trip?.alreadyRated ?? false,
    supportPhone: readSupportPhone(process.env.EXPO_PUBLIC_DROP_SUPPORT_PHONE),
    onRaiseFare: () => {
      void booking.raise(liveState.offerKobo + FARE_STEP_KOBO).then((ok) => {
        if (!ok) {
          dispatch({
            type: 'notice',
            message: booking.error ?? 'Could not raise this fare.',
          });
          return;
        }
        dispatch({
          type: 'hydrate',
          patch: { offerKobo: liveState.offerKobo + FARE_STEP_KOBO, fareTouched: true },
        });
      });
    },
    onKeepWaiting: () => {
      void booking.keepWaiting().then((ok) => {
        dispatch({
          type: 'notice',
          message: ok
            ? 'Still looking. Nearby riders can send a new offer.'
            : (booking.error ?? 'Could not extend this search.'),
        });
      });
    },
  };

  async function locate() {
    const fix = await readDeviceFix();
    if (!fix) {
      dispatch({
        type: 'notice',
        message: 'Location is off. Pickup stays at Allen Avenue, Ikeja until you confirm it.',
      });
      return;
    }
    const problem = tripZoneProblem(fix, fix, booking.zones);
    if (problem) {
      dispatch({ type: 'notice', message: problem });
      return;
    }
    booking.setPickupPoint(fix, 'Your location');
    dispatch({ type: 'setUser', lat: fix.lat, lng: fix.lng, located: true });
    mapRef.current?.locate(fix);
  }

  return (
    <View style={styles.canvas}>
      <View style={[styles.phone, { width: frame, height }]} testID="v2-root">
        {mapped ? (
          <MapStage
            mode={liveState.route === 'pickup' ? 'pickup' : showRoute ? 'trip' : 'browse'}
            user={{ lat: liveState.userLat, lng: liveState.userLng }}
            pickup={{ lat: liveState.pickupLat, lng: liveState.pickupLng }}
            dropoff={dropoff}
            dropoffLabel={booking.destination?.name ?? null}
            sheetHeight={sheetHeight}
            showWalk={liveState.route === 'pickup'}
            showRoute={showRoute}
            showKekes={false}
            showRadar={liveState.route === 'finding'}
            dimmed={liveState.route === 'schedule'}
            onCenter={(point) =>
              void onAction({ type: 'setPickup', lat: point.lat, lng: point.lng })
            }
            onRoute={setRouteKind}
            mapRef={mapRef}
            requestRoadRoute={async (from, to) => {
              const result = await booking.requestRoadRoute(
                { lat: from.lat, lng: from.lng },
                { lat: to.lat, lng: to.lng },
              );
              return result;
            }}
          />
        ) : null}
        <View style={styles.overlay} pointerEvents="box-none">
          {showBack ? (
            <View style={[styles.back, { top: Math.max(insets.top, 10) }]}>
              <CircleButton
                label="Back"
                testID="v2-back"
                onPress={() => void onAction({ type: 'back' })}
              >
                <BackIcon />
              </CircleButton>
            </View>
          ) : null}
          {mapped ? (
            <View style={[styles.zoom, { bottom: sheetHeight + 20 }]}>
              <CircleButton
                label="Your location"
                testID="v2-locate"
                size={48}
                onPress={() => void locate()}
              >
                <LocateIcon />
              </CircleButton>
            </View>
          ) : null}
          {liveState.route === 'pickup' ? (
            <View
              pointerEvents="none"
              style={[styles.bubbleWrap, { top: Math.max(88, (height - sheetHeight) * 0.42) }]}
            >
              <View style={styles.bubble}>
                <Text style={styles.bubbleText}>Pickup here</Text>
              </View>
              <View style={styles.tail} />
              <View style={styles.bubblePin} />
            </View>
          ) : null}
          <View
            pointerEvents="none"
            style={[
              styles.stage,
              !mapped && styles.stagePlain,
              !mapped && { paddingTop: api.top + (showBack ? 52 : 8) },
            ]}
          >
            <LiveScreens api={api} />
          </View>
          {liveState.notice || booking.error ? (
            <NoticeBanner
              message={liveState.notice ?? booking.error ?? ''}
              top={Math.max(insets.top, 12) + (showBack ? 56 : 8)}
              onDismiss={() => dispatch({ type: 'notice', message: null })}
            />
          ) : null}
          {liveState.sheet !== 'none' ? (
            <ModalSheet
              title={sheetCopy[liveState.sheet].title}
              body={sheetCopy[liveState.sheet].body}
              onClose={() => dispatch({ type: 'sheet', sheet: 'none' })}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const sheetCopy = {
  cash: {
    title: 'Cash',
    body: 'You pay the rider in cash when you arrive. DROP does not charge a card or hold a fare.',
  },
  call: {
    title: 'Call the rider',
    body: 'DROP opens your phone app with the assigned rider number when that number is available.',
  },
  share: {
    title: 'Share this trip',
    body: 'DROP copies a time-limited share link. Phone numbers, PIN, and fare stay hidden.',
  },
  services: {
    title: 'Keke only',
    body: 'DROP is a keke ride, paid in cash.',
  },
  none: { title: '', body: '' },
} as const;

function LiveScreens({ api }: { api: V2Api }) {
  switch (api.state.route) {
    case 'search':
      return <SearchScreen {...api} />;
    case 'pickup':
      return <PickupScreen {...api} />;
    case 'choose':
      return <ChooseScreen {...api} />;
    case 'schedule':
      return <ScheduleScreen {...api} />;
    case 'finding':
      return <FindingScreen {...api} />;
    case 'offers':
      return <OffersScreen {...api} />;
    case 'trip':
      return <TripScreen {...api} />;
    case 'rate':
      return <RateScreen {...api} />;
    case 'trips':
      return <LiveTripsScreen {...api} />;
    case 'account':
      return <LiveAccountScreen {...api} />;
    case 'safety':
      return <LiveSafetyScreen {...api} />;
    case 'notifications':
      return <LiveNotificationsScreen {...api} />;
    case 'editProfile':
      return <LiveEditProfileScreen {...api} />;
    case 'report':
      return <LiveReportScreen {...api} />;
    case 'rider':
      return <RiderScreen {...api} />;
    default:
      return <HomeScreen {...api} />;
  }
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: v2Color.canvas },
  canvas: { flex: 1, backgroundColor: v2Color.canvas, alignItems: 'center' },
  phone: { flex: 1, backgroundColor: v2Color.bg, overflow: 'hidden' },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  stage: { flex: 1 },
  stagePlain: { backgroundColor: v2Color.bg },
  back: { position: 'absolute', left: 16, zIndex: 5 },
  zoom: { position: 'absolute', right: 16, zIndex: 5, gap: 8 },
  bubbleWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 4 },
  bubble: {
    backgroundColor: v2Color.ink,
    borderRadius: 17,
    width: 96,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    ...v2Shadow.float,
  },
  bubbleText: {
    fontFamily: v2Font.semibold,
    fontWeight: 'normal',
    color: v2Color.onInk,
    fontSize: 13,
  },
  tail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: v2Color.ink,
  },
  bubblePin: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: v2Color.bg,
    borderWidth: 2,
    borderColor: v2Color.ink,
    marginTop: 2,
  },
});
