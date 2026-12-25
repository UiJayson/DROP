import { activeZoneSummary, canonicalPickup, canonicalPlaces, type Place } from '@drop/shared';
import { useEffect, useReducer, useRef, useState, type MutableRefObject } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassProvider } from '../components/glassyui/glass-provider';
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
  MinusIcon,
  ModalSheet,
  NoticeBanner,
  PlusIcon,
  V2PanelContext,
} from '../v2/chrome';
import { initialV2State, showsMap, v2Reducer, type V2Action, type V2State } from '../v2/flow';
import { v2Color, v2Font, v2Layout, v2Shadow } from '../v2/tokens';
import { readDeviceFix } from '../map/location';
import {
  WebAccountScreen,
  WebEditProfileScreen,
  WebNotificationsScreen,
  WebReportScreen,
  WebSafetyScreen,
  WebTripsScreen,
} from './PassengerExtras';
import { PassengerDesktopScreens } from './PassengerDesktop';
import { useGooglePlaces } from './useGooglePlaces';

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
    <GlassProvider defaultTheme="light">
      <GoogleMapsRoot>
        <PassengerWebBody mapsOn={Boolean(readGoogleMapsBrowserKey())} />
      </GoogleMapsRoot>
    </GlassProvider>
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
  const resolveGooglePlace = useRef<((id: string) => Promise<Place | null>) | null>(null);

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
      google === 'pending' && state.route === 'search' && state.query.trim().length >= 3
        ? googleSuggestions.length > 0
          ? googleSuggestions
          : canonicalPlaces
        : [...canonicalPlaces, ...rememberedPlaces()],
    pickupTitle: canonicalPickup.title,
    pickupArea: canonicalPickup.area,
    pin: '4821',
    zoneLabel: `Demo map · live service is ${activeZoneSummary()}`,
    quote: null,
    liveOffers: [],
    riderName: null,
    riderPlate: null,
    riderColour: null,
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
  const showZoom = state.route === 'home' || state.route === 'search';
  const mapSheet = desktop ? 0 : sheetHeight;

  async function locate() {
    const fix = await readDeviceFix();
    const lagos = Boolean(fix && fix.lat > 6.2 && fix.lat < 6.8 && fix.lng > 2.9 && fix.lng < 3.7);
    const point = lagos && fix ? fix : { lat: canonicalPickup.lat, lng: canonicalPickup.lng };
    dispatch({ type: 'setUser', lat: point.lat, lng: point.lng, located: lagos });
    mapRef.current?.locate(point);
  }

  const map = mapped ? (
    <MapStage
      mode={state.route === 'pickup' ? 'pickup' : showRoute ? 'trip' : 'browse'}
      user={{ lat: state.userLat, lng: state.userLng }}
      pickup={{ lat: state.pickupLat, lng: state.pickupLng }}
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
      {mapped ? (
        <View
          style={[
            styles.zoom,
            { bottom: desktop ? 20 : showZoom ? sheetHeight + 20 : sheetHeight - 24 },
          ]}
        >
          {showZoom ? (
            <>
              <CircleButton
                label="Zoom in"
                testID="v2-zoom-in"
                onPress={() => mapRef.current?.zoomBy(1)}
              >
                <PlusIcon />
              </CircleButton>
              <CircleButton
                label="Zoom out"
                testID="v2-zoom-out"
                onPress={() => mapRef.current?.zoomBy(-1)}
              >
                <MinusIcon />
              </CircleButton>
            </>
          ) : null}
          {state.route !== 'schedule' ? (
            <CircleButton
              label="Your location"
              testID="v2-locate"
              size={48}
              onPress={() => void locate()}
            >
              <LocateIcon />
            </CircleButton>
          ) : null}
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
          <View style={styles.bubblePin} />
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
        query={state.query}
        bias={{ lat: state.pickupLat, lng: state.pickupLng }}
        enabled={state.route === 'search'}
        onSuggestions={setGoogleSuggestions}
        resolveRef={resolveGooglePlace}
      />
    ) : null;

  if (desktop) {
    return (
      <View style={styles.desktop} testID="web-passenger">
        {placesBridge}
        <V2PanelContext.Provider value={polishedDesktop ? false : mapped}>
          <View style={[styles.panel, polishedDesktop && styles.panelWide]}>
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
          {mapped ? (
            <View style={[styles.zoom, { bottom: 20 }]}>
              {showZoom ? (
                <>
                  <CircleButton
                    label="Zoom in"
                    testID="v2-zoom-in"
                    onPress={() => mapRef.current?.zoomBy(1)}
                  >
                    <PlusIcon />
                  </CircleButton>
                  <CircleButton
                    label="Zoom out"
                    testID="v2-zoom-out"
                    onPress={() => mapRef.current?.zoomBy(-1)}
                  >
                    <MinusIcon />
                  </CircleButton>
                </>
              ) : null}
              {state.route !== 'schedule' ? (
                <CircleButton
                  label="Your location"
                  testID="v2-locate"
                  size={48}
                  onPress={() => void locate()}
                >
                  <LocateIcon />
                </CircleButton>
              ) : null}
            </View>
          ) : (
            <View style={styles.mapEmpty}>
              <Text style={styles.mapEmptyTitle}>Ikeja sample map</Text>
              <Text style={styles.mapEmptyBody}>
                Open Home or start a ride to see the demo map. Nothing here is a live trip.
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.mobile} testID="web-passenger">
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
    body: 'You pay the rider in cash when you arrive. This preview does not charge a card or hold a fare.',
  },
  call: {
    title: 'No call is placed',
    body: 'A real trip would call the rider. This demo does not open the phone.',
  },
  share: {
    title: 'No link is sent',
    body: 'A real trip would share the rider’s plate and live location. Nothing is sent from here.',
  },
  services: {
    title: 'DEMO · Coming soon',
    body: 'Send Items is not available in this demo. Nothing is booked or sent.',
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
