import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_500Medium } from '@expo-google-fonts/bricolage-grotesque/500Medium';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { activeZoneSummary, canonicalPickup, canonicalPlaces } from '@drop/shared';
import { useFonts } from 'expo-font';
import { useReducer, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AccountScreen,
  OtpScreen,
  PhoneScreen,
  RiderScreen,
  TripsScreen,
  WelcomeScreen,
} from './AccountScreens';
import { GoogleMapsRoot } from './GoogleMapsRoot';
import { MapStage } from './MapStage';
import { catalogPlaceById } from './place-catalog';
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
import {
  BackIcon,
  CircleButton,
  LocateIcon,
  MinusIcon,
  ModalSheet,
  NoticeBanner,
  PlusIcon,
} from './chrome';
import { initialV2State, showsMap, v2Reducer } from './flow';
import { readDeviceFix } from '../map/location';
import {
  WebEditProfileScreen,
  WebNotificationsScreen,
  WebReportScreen,
  WebSafetyScreen,
} from '../web/PassengerExtras';
import { v2Color, v2Font, v2Shadow } from './tokens';

export function DesignV2({ demo = true }: { demo?: boolean }) {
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
        <V2Shell demo={demo} />
      </GoogleMapsRoot>
    </SafeAreaProvider>
  );
}

function V2Shell({ demo }: { demo: boolean }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [state, dispatch] = useReducer(v2Reducer, undefined, initialV2State);
  const [sheetHeight, setSheetHeight] = useState(Math.round(height * 0.46));
  const [routeKind, setRouteKind] = useState<RouteKind>('none');
  const mapRef = useRef<V2MapHandle | null>(null);
  const place = state.placeId ? catalogPlaceById(state.placeId) : undefined;
  const mapped = showsMap(state.route);
  const rooted =
    state.route === 'welcome' ||
    state.route === 'home' ||
    state.route === 'trips' ||
    state.route === 'account';
  const showBack = !rooted && state.stack.length > 0;
  const frame = Math.min(width, 440);
  const api: V2Api = {
    state,
    dispatch,
    routeKind,
    onSheet: setSheetHeight,
    top: Math.max(insets.top, 12),
    bottom: Math.max(insets.bottom, 12),
    mode: demo ? 'demo' : 'live',
    places: canonicalPlaces,
    pickupTitle: canonicalPickup.title,
    pickupArea: canonicalPickup.area,
    pin: demo ? '4821' : null,
    zoneLabel: demo ? `Demo map · live service is ${activeZoneSummary()}` : activeZoneSummary(),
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
  /** Match the reference: zoom only on browse/home. Booking screens keep locate + back. */
  const showZoom = state.route === 'home' || state.route === 'search';

  async function locate() {
    const fix = await readDeviceFix();
    const lagos = Boolean(fix && fix.lat > 6.2 && fix.lat < 6.8 && fix.lng > 2.9 && fix.lng < 3.7);
    const point = lagos && fix ? fix : { lat: canonicalPickup.lat, lng: canonicalPickup.lng };
    dispatch({ type: 'setUser', lat: point.lat, lng: point.lng, located: lagos });
    mapRef.current?.locate(point);
  }

  return (
    <View style={styles.canvas}>
      <View style={[styles.phone, { width: frame, height }]} testID="v2-root">
        {demo ? (
          <View style={styles.demoBanner} testID="v2-demo-banner">
            <Text style={styles.demoBannerText}>
              DEMO · sample riders, trips, and OTP. Not live.
            </Text>
          </View>
        ) : null}
        {mapped ? (
          <MapStage
            mode={state.route === 'pickup' ? 'pickup' : showRoute ? 'trip' : 'browse'}
            user={{ lat: state.userLat, lng: state.userLng }}
            pickup={{ lat: state.pickupLat, lng: state.pickupLng }}
            dropoff={dropoff}
            dropoffLabel={place?.name ?? null}
            sheetHeight={sheetHeight}
            showWalk={state.route === 'pickup'}
            showRoute={showRoute}
            showKekes={false}
            showRadar={showRadar}
            dimmed={state.route === 'schedule'}
            onCenter={(point) => dispatch({ type: 'setPickup', lat: point.lat, lng: point.lng })}
            onRoute={setRouteKind}
            mapRef={mapRef}
          />
        ) : null}
        <View style={styles.overlay} pointerEvents="box-none">
          {showBack ? (
            <View style={[styles.back, { top: Math.max(insets.top, 10) }]}>
              <CircleButton
                label="Back"
                testID="v2-back"
                onPress={() => dispatch({ type: 'back' })}
              >
                <BackIcon />
              </CircleButton>
            </View>
          ) : null}
          {mapped ? (
            <View style={[styles.zoom, { bottom: showZoom ? sheetHeight + 20 : sheetHeight - 24 }]}>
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
          {state.route === 'pickup' ? (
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
            <Screens api={api} />
          </View>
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
        </View>
      </View>
    </View>
  );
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
    title: 'Keke only',
    body: 'DROP is a keke ride, paid in cash. Other services are not part of this preview.',
  },
  none: { title: '', body: '' },
} as const;

function Screens({ api }: { api: V2Api }) {
  switch (api.state.route) {
    case 'welcome':
      return <WelcomeScreen {...api} />;
    case 'phone':
      return <PhoneScreen {...api} />;
    case 'otp':
      return <OtpScreen {...api} />;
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
      return <TripsScreen {...api} />;
    case 'account':
      return <AccountScreen {...api} />;
    case 'rider':
      return <RiderScreen {...api} />;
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
  demoBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 40,
    backgroundColor: v2Color.ink,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  demoBannerText: {
    color: v2Color.onInk,
    textAlign: 'center',
    fontSize: 12,
    fontFamily: v2Font.semibold,
  },
});
