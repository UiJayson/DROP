import { Feather } from '../v2/Feather';
import { activeZoneSummary, canonicalPickup, canonicalPlaces, type Place } from '@drop/shared';
import { useEffect, useReducer, useRef, useState, type MutableRefObject } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoogleMapsRoot } from '../v2/GoogleMapsRoot';
import { MapStage } from '../v2/MapStage';
import type { V2MapHandle } from '../v2/MapStage.types';
import { readGoogleMapsBrowserKey } from '../v2/google-maps-config';
import { catalogPlaceById, isGooglePlaceId, rememberedPlaces } from '../v2/place-catalog';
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
} from '../v2/RideScreens';
import type { RouteKind, V2Api } from '../v2/api';
import {
  BackIcon,
  CircleButton,
  LocateIcon,
  ModalSheet,
  NoticeBanner,
  V2PanelContext,
} from '../v2/chrome';
import {
  PINNED_LABEL,
  initialV2State,
  showsMap,
  v2Reducer,
  type V2Action,
  type V2State,
} from '../v2/flow';
import { v2Color, v2Font, v2Layout, v2Shadow } from '../v2/tokens';
import { readDeviceFixDetailed } from '../map/location';
import {
  WebAccountScreen,
  WebEditProfileScreen,
  WebNotificationsScreen,
  WebReportScreen,
  WebSafetyScreen,
  WebTripsScreen,
} from './PassengerExtras';
import { PassengerDesktopScreens } from './PassengerDesktop';
import { useAppPrefs } from './preferences';
import { useGooglePlaces } from './useGooglePlaces';
import { reverseGeocode, reverseGeocodeNearby, useLocationSearch } from './useLocationSearch';

function webInitialState(): V2State {
  return { ...initialV2State(), route: 'home', stack: [] };
}

function webPassengerReducer(state: V2State, action: V2Action): V2State {
  if (action.type === 'signOut') {
    return webInitialState();
  }
  const next = v2Reducer(state, action);
  if (next.route === 'welcome' || next.route === 'phone' || next.route === 'otp') {
    return { ...next, route: 'home', stack: [] };
  }
  return next;
}

export function PassengerWeb() {
  return (
    <GoogleMapsRoot>
      <PassengerWebBody mapsOn={Boolean(readGoogleMapsBrowserKey())} />
    </GoogleMapsRoot>
  );
}

function PassengerWebBody({ mapsOn }: { mapsOn: boolean }) {
  if (mapsOn) {
    return <PassengerWebWithPlaces />;
  }
  return <PassengerWebCore google={null} />;
}

function PassengerWebWithPlaces() {
  return <PassengerWebCore google="pending" />;
}

function PassengerWebCore({ google }: { google: 'pending' | null }) {
  const { palette, t } = useAppPrefs();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const desktop = width >= v2Layout.bpTablet;
  const polishedDesktop = width >= 1100;
  const [state, dispatch] = useReducer(webPassengerReducer, undefined, webInitialState);
  const [sheetHeight, setSheetHeight] = useState(Math.round(height * 0.46));
  const [routeKind, setRouteKind] = useState<RouteKind>('none');
  const mapRef = useRef<V2MapHandle | null>(null);
  const place = state.placeId ? catalogPlaceById(state.placeId) : undefined;
  const [googleSuggestions, setGoogleSuggestions] = useState<readonly Place[]>([]);
  const [detectedNearby, setDetectedNearby] = useState<readonly Place[]>([]);
  const [locating, setLocating] = useState(false);
  const resolveGooglePlace = useRef<((id: string) => Promise<Place | null>) | null>(null);
  const pickupBias = { lat: state.pickupLat, lng: state.pickupLng };
  const searchScope = state.route === 'pickup' ? 'pickup' : state.searchField;
  const search = useLocationSearch({
    scope: searchScope,
    query: searchScope === 'pickup' ? state.pickupQuery : state.query,
    bias: pickupBias,
    enabled: state.route === 'search' || state.route === 'pickup',
    googleActive: google === 'pending',
    googleSuggestions,
  });

  // A dropped pin gets a street name once the geocoder answers. Never overrides a typed choice.
  useEffect(() => {
    if (!state.pickupSet || state.pickupLabel !== PINNED_LABEL) {
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void reverseGeocode({ lat: state.pickupLat, lng: state.pickupLng }, controller.signal).then(
        (label) => {
          if (label) {
            dispatch({ type: 'labelPickup', label });
          }
        },
      );
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [state.pickupSet, state.pickupLabel, state.pickupLat, state.pickupLng]);

  async function selectPickup(selected: Place) {
    let target = selected;
    if (isGooglePlaceId(selected.id)) {
      const resolved = await resolveGooglePlace.current?.(selected.id);
      if (!resolved) {
        dispatch({ type: 'notice', message: 'Could not open that place. Try another search.' });
        return;
      }
      target = resolved;
    }
    dispatch({ type: 'pickPickup', lat: target.lat, lng: target.lng, label: target.name });
    mapRef.current?.locate({ lat: target.lat, lng: target.lng });
  }

  function dispatchPlace(action: V2Action) {
    if (action.type === 'pickPlace' && isGooglePlaceId(action.id)) {
      void (async () => {
        const resolved = await resolveGooglePlace.current?.(action.id);
        if (!resolved) {
          dispatch({
            type: 'notice',
            message: 'Could not open that place. Try another search.',
          });
          return;
        }
        dispatch(action);
      })();
      return;
    }
    dispatch(action);
  }
  const mapped = showsMap(state.route) || (width >= 1100 && state.route === 'rate');
  const rooted = state.route === 'home' || state.route === 'trips' || state.route === 'account';
  const showBack = !rooted && state.stack.length > 0;
  const topInset = Math.max(insets.top, 12);
  const bottomInset = Math.max(insets.bottom, 12);
  const api: V2Api = {
    state,
    dispatch: dispatchPlace,
    routeKind,
    onSheet: setSheetHeight,
    top: topInset,
    bottom: bottomInset,
    mode: 'demo',
    places:
      state.route === 'search' && searchScope === 'destination'
        ? search.results
        : [...canonicalPlaces, ...rememberedPlaces()],
    pickupTitle: state.pickupLabel ?? '',
    pickupArea: canonicalPickup.area,
    pin: '4821',
    zoneLabel: activeZoneSummary(),
    quote: null,
    liveOffers: [],
    riderName: null,
    riderPlate: null,
    riderColour: null,
    onLocate: () => void locate(true),
    pickupSuggestions:
      searchScope === 'pickup'
        ? search.results.length > 0
          ? search.results
          : detectedNearby
        : [],
    searchStatus: locating ? 'loading' : search.status,
    onSelectPickupPlace: (selected) => {
      setDetectedNearby([]);
      void selectPickup(selected);
    },
  };
  const dropoff = place ? { lat: place.lat, lng: place.lng } : null;
  const showRoute =
    Boolean(dropoff) &&
    (state.route === 'choose' ||
      state.route === 'schedule' ||
      state.route === 'finding' ||
      state.route === 'offers' ||
      state.route === 'trip');
  const showRadar = state.route === 'finding';
  const mapSheet = desktop ? 0 : sheetHeight;

  /** Runs only when the rider taps a location control. Works identically in regular and scheduled flows. */
  async function locate(asPickup: boolean) {
    setLocating(true);
    dispatch({ type: 'notice', message: t('loc.detecting') });
    const res = await readDeviceFixDetailed();
    if (!res.ok) {
      setLocating(false);
      setDetectedNearby([]);
      const reasonKey =
        res.reason === 'denied'
          ? 'loc.denied'
          : res.reason === 'insecure'
            ? 'loc.insecure'
            : res.reason === 'timeout'
              ? 'loc.timeout'
              : res.reason === 'unsupported'
                ? 'loc.unsupported'
                : 'loc.unavailable';
      dispatch({ type: 'notice', message: t(reasonKey) });
      return;
    }
    const fix = res.point;
    dispatch({ type: 'setUser', lat: fix.lat, lng: fix.lng, located: true });
    mapRef.current?.locate(fix);
    const nearby = await reverseGeocodeNearby(fix);
    setLocating(false);
    const readable = nearby[0]?.name ?? `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)}`;
    if (asPickup) {
      setDetectedNearby(nearby);
      dispatch({ type: 'pickPickup', lat: fix.lat, lng: fix.lng, label: readable });
      dispatch({ type: 'focusField', field: 'pickup' });
      dispatch({
        type: 'notice',
        message:
          nearby.length > 0
            ? t('loc.detectedVerify', { address: readable })
            : t('loc.detected', { address: readable }),
      });
    } else {
      dispatch({ type: 'notice', message: null });
    }
  }

  const map = mapped ? (
    <MapStage
      mode={state.route === 'pickup' ? 'pickup' : showRoute ? 'trip' : 'browse'}
      user={state.userLocated ? { lat: state.userLat, lng: state.userLng } : null}
      pickup={{ lat: state.pickupLat, lng: state.pickupLng }}
      pickupSet={state.pickupSet}
      dropoff={dropoff}
      dropoffLabel={place?.name ?? null}
      sheetHeight={mapSheet}
      showWalk={state.route === 'pickup'}
      showRoute={showRoute}
      showKekes={false}
      showRadar={showRadar}
      dimmed={state.route === 'schedule'}
      onCenter={(point) => dispatch({ type: 'setPickup', lat: point.lat, lng: point.lng })}
      onRoute={setRouteKind}
      mapRef={mapRef}
    />
  ) : null;

  const chrome = (
    <>
      {showBack ? (
        <View style={[styles.back, { top: Math.max(insets.top, 10) }]}>
          <CircleButton label="Back" testID="v2-back" onPress={() => dispatch({ type: 'back' })}>
            <BackIcon />
          </CircleButton>
        </View>
      ) : null}
      {mapped && state.route !== 'schedule' ? (
        <View style={[styles.zoom, { bottom: desktop ? 20 : sheetHeight + 16 }]}>
          <CircleButton
            label="Your location"
            testID="v2-locate"
            size={46}
            onPress={() => void locate(false)}
          >
            <LocateIcon />
          </CircleButton>
        </View>
      ) : null}
      {state.route === 'pickup' && !desktop ? (
        <View
          pointerEvents="none"
          style={[styles.bubbleWrap, { top: Math.max(88, (height - sheetHeight) * 0.42) }]}
        >
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>Pickup here</Text>
          </View>
          <View style={styles.tail} />
          <View style={styles.bubblePinIcon}>
            <Feather name="map-pin" size={20} color={v2Color.ink} />
          </View>
        </View>
      ) : null}
    </>
  );

  const screens = (
    <View
      pointerEvents="box-none"
      style={[
        styles.stage,
        !mapped && styles.stagePlain,
        !mapped && { paddingTop: topInset + (showBack ? 52 : 8) },
      ]}
    >
      <PassengerScreens api={api} />
    </View>
  );

  const notices = (
    <>
      {state.notice ? (
        <NoticeBanner
          message={state.notice}
          top={Math.max(insets.top, 12) + (showBack ? 56 : 8)}
          onDismiss={() => dispatch({ type: 'notice', message: null })}
        />
      ) : null}
      {state.sheet !== 'none' ? (
        <ModalSheet
          title={sheetCopy[state.sheet].title}
          body={sheetCopy[state.sheet].body}
          onClose={() => dispatch({ type: 'sheet', sheet: 'none' })}
        />
      ) : null}
    </>
  );

  const placesBridge =
    google === 'pending' ? (
      <PlacesBridge
        query={searchScope === 'pickup' ? state.pickupQuery : state.query}
        bias={{ lat: state.pickupLat, lng: state.pickupLng }}
        enabled={state.route === 'search' || state.route === 'pickup'}
        onSuggestions={setGoogleSuggestions}
        resolveRef={resolveGooglePlace}
      />
    ) : null;

  if (desktop) {
    return (
      <View style={[styles.desktop, { backgroundColor: palette.canvas }]} testID="web-passenger">
        {placesBridge}
        <V2PanelContext.Provider value={polishedDesktop ? false : mapped}>
          <View
            style={[
              styles.panel,
              polishedDesktop && styles.panelWide,
              { backgroundColor: palette.bg, borderRightColor: palette.line },
            ]}
          >
            {polishedDesktop ? (
              <>
                {showBack ? (
                  <View style={styles.panelBack}>
                    <CircleButton
                      label="Back"
                      testID="v2-back"
                      onPress={() => dispatch({ type: 'back' })}
                    >
                      <BackIcon />
                    </CircleButton>
                  </View>
                ) : null}
                <PassengerDesktopScreens api={api} />
                {state.notice ? (
                  <NoticeBanner
                    message={state.notice}
                    top={12}
                    onDismiss={() => dispatch({ type: 'notice', message: null })}
                  />
                ) : null}
                {state.sheet !== 'none' ? (
                  <ModalSheet
                    title={sheetCopy[state.sheet].title}
                    body={sheetCopy[state.sheet].body}
                    onClose={() => dispatch({ type: 'sheet', sheet: 'none' })}
                  />
                ) : null}
              </>
            ) : (
              <>
                {showBack ? (
                  <View style={styles.panelBack}>
                    <CircleButton
                      label="Back"
                      testID="v2-back"
                      onPress={() => dispatch({ type: 'back' })}
                    >
                      <BackIcon />
                    </CircleButton>
                  </View>
                ) : null}
                {screens}
                {state.notice ? (
                  <NoticeBanner
                    message={state.notice}
                    top={12}
                    onDismiss={() => dispatch({ type: 'notice', message: null })}
                  />
                ) : null}
                {state.sheet !== 'none' ? (
                  <ModalSheet
                    title={sheetCopy[state.sheet].title}
                    body={sheetCopy[state.sheet].body}
                    onClose={() => dispatch({ type: 'sheet', sheet: 'none' })}
                  />
                ) : null}
              </>
            )}
          </View>
        </V2PanelContext.Provider>
        <View style={styles.mapPane}>
          {map}
          {state.route === 'pickup' ? (
            <View pointerEvents="none" style={styles.centerPin}>
              <View style={styles.bubble}>
                <Text style={styles.bubbleText}>Pickup here</Text>
              </View>
              <View style={styles.tail} />
              <View style={styles.bubblePinIcon}>
                <Feather name="map-pin" size={22} color={v2Color.ink} />
              </View>
            </View>
          ) : null}
          {mapped && state.route !== 'schedule' ? (
            <View style={[styles.zoom, { bottom: 20 }]}>
              <CircleButton
                label="Your location"
                testID="v2-locate"
                size={46}
                onPress={() => void locate(false)}
              >
                <LocateIcon />
              </CircleButton>
            </View>
          ) : !mapped ? (
            <View style={styles.mapEmpty}>
              <Text style={styles.mapEmptyTitle}>Ikeja map</Text>
              <Text style={styles.mapEmptyBody}>
                Open Home or start a ride to view the live map and nearby kekes.
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.mobile, { backgroundColor: palette.bg }]} testID="web-passenger">
      {placesBridge}
      {map}
      <View style={styles.overlay} pointerEvents="box-none">
        {chrome}
        {screens}
        {notices}
      </View>
    </View>
  );
}

function PlacesBridge({
  query,
  bias,
  enabled,
  onSuggestions,
  resolveRef,
}: {
  query: string;
  bias: { lat: number; lng: number };
  enabled: boolean;
  onSuggestions: (places: readonly Place[]) => void;
  resolveRef: MutableRefObject<((id: string) => Promise<Place | null>) | null>;
}) {
  const { suggestions, resolvePlace } = useGooglePlaces(query, bias, enabled);
  useEffect(() => {
    resolveRef.current = resolvePlace;
  }, [resolvePlace, resolveRef]);
  useEffect(() => {
    onSuggestions(suggestions);
  }, [onSuggestions, suggestions]);
  return null;
}

const sheetCopy = {
  cash: {
    title: 'Cash',
    body: 'Pay your rider in cash when you arrive. Your agreed fare is locked before the trip starts.',
  },
  call: {
    title: 'Call rider',
    body: 'Use your phone to contact your assigned rider directly once matched.',
  },
  share: {
    title: 'Share trip',
    body: 'Share your rider’s plate number and live trip status with someone you trust.',
  },
  services: {
    title: 'Send Items · Coming soon',
    body: 'Package delivery is launching soon in Lagos.',
  },
  none: { title: '', body: '' },
} as const;

function PassengerScreens({ api }: { api: V2Api }) {
  switch (api.state.route) {
    case 'home':
      return <HomeScreen {...api} />;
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
      return <HomeScreen {...api} />;
  }
}

const styles = StyleSheet.create({
  mobile: { flex: 1, backgroundColor: v2Color.bg, overflow: 'hidden' },
  desktop: { flex: 1, flexDirection: 'row', backgroundColor: v2Color.canvas },
  panel: {
    width: 420,
    maxWidth: '42%',
    backgroundColor: v2Color.bg,
    borderRightWidth: 1,
    borderRightColor: v2Color.line,
    overflow: 'hidden',
  },
  panelWide: {
    width: 480,
    maxWidth: 520,
  },
  panelBack: { paddingHorizontal: 16, paddingTop: 12 },
  mapPane: { flex: 1, backgroundColor: v2Color.canvas, overflow: 'hidden' },
  mapEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  mapEmptyTitle: {
    fontFamily: v2Font.semibold,
    fontWeight: 'normal',
    fontSize: 22,
    letterSpacing: -0.6,
    color: v2Color.text,
  },
  mapEmptyBody: {
    fontFamily: v2Font.regular,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 22,
    color: v2Color.textSecondary,
    textAlign: 'center',
    maxWidth: 360,
  },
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
  centerPin: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -48,
    marginTop: -92,
    width: 96,
    alignItems: 'center',
    zIndex: 4,
  },
  bubblePinIcon: {
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
