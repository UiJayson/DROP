import {
  FARE_STEP_KOBO,
  KEKE_SPEED_MPS,
  canonicalPickup,
  digitsOnly,
  estimateRoadM,
  formatNaira,
  phoneFromNational,
  quoteFare,
  festacFareRule,
  type EarningTrip,
  type Place,
  type PrototypeOffer,
} from '@drop/shared';

import { catalogPlaceById } from './place-catalog';

/**
 * Neutral Lagos map centre. It only frames the camera before the rider has chosen
 * anything. It is never shown as a pickup, a label, or a marker.
 */
export const LAGOS_CENTER = { lat: 6.5244, lng: 3.3792 } as const;

/** Label for a pickup set by dragging the map pin (replaced by a street name when found). */
export const PINNED_LABEL = 'Pinned location';

export type SearchField = 'pickup' | 'destination';

export const DEMO_OTP = '482913';

export const DEMO_NOTE = 'Negotiated cash fares for Lagos keke rides.';

export const v2Routes = [
  'welcome',
  'phone',
  'otp',
  'home',
  'search',
  'pickup',
  'choose',
  'schedule',
  'finding',
  'offers',
  'trip',
  'rate',
  'account',
  'trips',
  'rider',
  'safety',
  'notifications',
  'editProfile',
  'report',
] as const;

export type V2Route = (typeof v2Routes)[number];

export type TierId = 'drop' | 'shared';

export type TripPhase = 'arriving' | 'ontrip' | 'cash';

export type ScheduleWhen = 'pickup' | 'dropoff';

export type V2Sheet = 'none' | 'cash' | 'call' | 'share' | 'services';

export type V2Schedule = {
  active: boolean;
  /** Schedule card tapped before a destination exists: pick the place first. */
  pending: boolean;
  when: ScheduleWhen;
  dayIndex: number;
  hour: number;
  minute: number;
  period: 'am' | 'pm';
};

export type V2State = {
  route: V2Route;
  stack: V2Route[];
  national: string;
  otp: string;
  query: string;
  pickupQuery: string;
  pickupLabel: string | null;
  placeId: string | null;
  /** True only after the rider chose a pickup: suggestion, current location, or map pin. */
  pickupSet: boolean;
  pickupLat: number;
  pickupLng: number;
  /** True only after the rider asked for their location. */
  userLocated: boolean;
  userLat: number;
  userLng: number;
  searchField: SearchField;
  landmark: string;
  offerKobo: number;
  fareTouched: boolean;
  tier: TierId;
  schedule: V2Schedule;
  offerId: string | null;
  hiddenOfferIds: string[];
  agreedKobo: number | null;
  tripPhase: TripPhase;
  stars: number;
  tags: string[];
  past: EarningTrip[];
  notice: string | null;
  sheet: V2Sheet;
  riderOnline: boolean;
  passengers: number;
};

export type V2Action =
  | { type: 'continue' }
  | { type: 'editPhone'; value: string }
  | { type: 'sendCode' }
  | { type: 'editOtp'; value: string }
  | { type: 'verify' }
  | { type: 'back' }
  | { type: 'tab'; tab: 'home' | 'trips' | 'account' }
  | { type: 'openSafety' }
  | { type: 'openNotifications' }
  | { type: 'openEditProfile' }
  | { type: 'openReport' }
  | { type: 'openSearch' }
  | { type: 'search'; query: string }
  | { type: 'editPickupQuery'; query: string }
  | { type: 'focusField'; field: SearchField }
  | { type: 'labelPickup'; label: string }
  | { type: 'pickPickup'; lat: number; lng: number; label: string }
  | { type: 'pickPlace'; id: string }
  | { type: 'setPickup'; lat: number; lng: number }
  | { type: 'setLandmark'; note: string }
  | { type: 'confirmPickup' }
  | { type: 'setTier'; tier: TierId }
  | { type: 'stepFare'; direction: -1 | 1 }
  | { type: 'openSchedule' }
  | { type: 'setSchedule'; patch: Partial<V2Schedule> }
  | { type: 'confirmSchedule' }
  | { type: 'request' }
  | { type: 'showOffers' }
  | { type: 'acceptOffer'; id: string }
  | { type: 'declineOffer'; id: string }
  | { type: 'reviseFare' }
  | { type: 'boarded' }
  | { type: 'endTrip' }
  | { type: 'paid' }
  | { type: 'setStars'; stars: number }
  | { type: 'toggleTag'; tag: string }
  | { type: 'finish' }
  | { type: 'sheet'; sheet: V2Sheet }
  | { type: 'notice'; message: string | null }
  | { type: 'signOut' }
  | { type: 'openRider' }
  | { type: 'setRiderOnline'; online: boolean }
  | { type: 'setPassengers'; count: number }
  | { type: 'setUser'; lat: number; lng: number; located: boolean }
  | { type: 'hydrate'; patch: Partial<V2State> };

const mapRoutes: readonly V2Route[] = [
  'home',
  'search',
  'pickup',
  'choose',
  'schedule',
  'finding',
  'offers',
  'trip',
];

export function showsMap(route: V2Route): boolean {
  return mapRoutes.includes(route);
}

export function initialV2State(): V2State {
  return {
    route: 'welcome',
    stack: [],
    national: '',
    otp: '',
    query: '',
    pickupQuery: '',
    pickupLabel: null,
    placeId: null,
    pickupSet: false,
    pickupLat: LAGOS_CENTER.lat,
    pickupLng: LAGOS_CENTER.lng,
    userLocated: false,
    userLat: LAGOS_CENTER.lat,
    userLng: LAGOS_CENTER.lng,
    searchField: 'destination',
    landmark: '',
    offerKobo: defaultCanonicalQuote().midpointKobo,
    fareTouched: false,
    tier: 'drop',
    schedule: {
      active: false,
      pending: false,
      when: 'pickup',
      dayIndex: 0,
      hour: 9,
      minute: 41,
      period: 'am',
    },
    offerId: null,
    hiddenOfferIds: [],
    agreedKobo: null,
    tripPhase: 'arriving',
    stars: 0,
    tags: [],
    past: [
      { id: 't1', route: 'Ikeja → Computer Village', fareKobo: 70_000, when: 'Today, 7:40 AM' },
      {
        id: 't2',
        route: 'Allen Avenue → Ikeja City Mall',
        fareKobo: 50_000,
        when: 'Today, 9:05 AM',
      },
    ],
    notice: null,
    sheet: 'none',
    riderOnline: true,
    passengers: 0,
  };
}

function push(state: V2State, route: V2Route, patch: Partial<V2State> = {}): V2State {
  return {
    ...state,
    ...patch,
    route,
    stack: [...state.stack, state.route],
    notice: null,
    sheet: 'none',
  };
}

export function quoteForCanonicalPlace(id: string) {
  const place = catalogPlaceById(id);
  if (!place || place.restricted) {
    return undefined;
  }
  return quoteFare(estimateRoadM(canonicalPickup, place), festacFareRule);
}

/** Fare range for the rider's real pickup and a chosen place. */
export function quoteBetween(from: { lat: number; lng: number }, placeId: string) {
  const place = catalogPlaceById(placeId);
  if (!place) {
    return undefined;
  }
  return quoteFare(estimateRoadM(from, place), festacFareRule);
}

export function distanceBetween(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(to.lat - from.lat);
  const dLng = rad(to.lng - from.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h))));
}

export function defaultCanonicalQuote() {
  const quote = quoteForCanonicalPlace('ikeja-mall');
  if (!quote) {
    throw new Error('canonical Ikeja place is missing a fare quote');
  }
  return quote;
}

export function activeQuote(state: V2State) {
  if (!state.placeId) {
    return null;
  }
  const from = state.pickupSet
    ? { lat: state.pickupLat, lng: state.pickupLng }
    : { lat: canonicalPickup.lat, lng: canonicalPickup.lng };
  return quoteBetween(from, state.placeId) ?? null;
}

export function demoOffers(offerKobo: number): PrototypeOffer[] {
  return [
    {
      id: 'adaeze',
      name: 'Chinedu O.',
      rating: 4.92,
      rides: 142,
      plate: 'KJA-482-AA',
      colour: 'Yellow',
      etaMin: 3,
      dropoffMin: 0,
      seats: 0,
      amountKobo: offerKobo,
      kind: 'accept',
    },
    {
      id: 'chinedu',
      name: 'Ngozi E.',
      rating: 4.86,
      rides: 98,
      plate: 'LSR-219-BK',
      colour: 'Yellow',
      etaMin: 6,
      dropoffMin: 4,
      seats: 2,
      amountKobo: offerKobo + 20_000,
      kind: 'counter',
    },
  ];
}

export function visibleOffers(state: V2State): PrototypeOffer[] {
  return demoOffers(state.offerKobo).filter((offer) => !state.hiddenOfferIds.includes(offer.id));
}

export function selectedOffer(state: V2State): PrototypeOffer | undefined {
  if (!state.offerId) {
    return undefined;
  }
  return demoOffers(state.offerKobo).find((offer) => offer.id === state.offerId);
}

export function placeFromCatalog(id: string | null): Place | undefined {
  return id ? catalogPlaceById(id) : undefined;
}

export function tierPrice(state: V2State, tier: TierId): number {
  if (tier === state.tier) {
    return state.offerKobo;
  }
  const quote = activeQuote(state);
  if (!quote) {
    return state.offerKobo;
  }
  return tier === 'shared' ? quote.suggestedLowKobo : quote.midpointKobo;
}

export function rideMinutes(distanceM: number): number {
  return Math.max(8, Math.ceil(distanceM / KEKE_SPEED_MPS / 60));
}

export function clockMinutes(hour: number, minute: number, period: 'am' | 'pm'): number {
  const base = hour % 12;
  return (period === 'pm' ? base + 12 : base) * 60 + minute;
}

export function formatClock(total: number): string {
  const wrapped = ((total % 1440) + 1440) % 1440;
  const hh24 = Math.floor(wrapped / 60);
  const minute = wrapped % 60;
  const period = hh24 >= 12 ? 'PM' : 'AM';
  const hour = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${hour}:${String(minute).padStart(2, '0')} ${period}`;
}

export function dayChoices(now = new Date()): string[] {
  return Array.from({ length: 7 }, (_, index) => {
    if (index === 0) {
      return 'Today';
    }
    if (index === 1) {
      return 'Tomorrow';
    }
    const date = new Date(now);
    date.setDate(date.getDate() + index);
    return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  });
}

export const hourChoices = Array.from({ length: 12 }, (_, index) => String(index + 1));
export const minuteChoices = Array.from({ length: 60 }, (_, index) =>
  String(index).padStart(2, '0'),
);
export const periodChoices = ['am', 'pm'] as const;

export function formatKm(distanceM: number): string {
  if (distanceM < 1000) {
    return `${distanceM} m`;
  }
  return `${(distanceM / 1000).toFixed(1)} km`;
}

export function fareLabel(kobo: number): string {
  return formatNaira(kobo);
}

export function v2Reducer(state: V2State, action: V2Action): V2State {
  switch (action.type) {
    case 'hydrate':
      return { ...state, ...action.patch };
    case 'notice':
      return { ...state, notice: action.message };
    case 'sheet':
      return { ...state, sheet: action.sheet, notice: null };
    case 'continue':
      return state.route === 'welcome' ? push(state, 'phone') : state;
    case 'editPhone':
      return { ...state, national: digitsOnly(action.value, 11), notice: null };
    case 'sendCode': {
      if (!phoneFromNational(state.national)) {
        return { ...state, notice: 'Enter a valid Nigerian mobile number. No text is sent.' };
      }
      return push(state, 'otp', { otp: '' });
    }
    case 'editOtp':
      return { ...state, otp: digitsOnly(action.value, 6), notice: null };
    case 'verify': {
      if (state.otp !== DEMO_OTP) {
        return {
          ...state,
          notice: `That is not the demo code ${DEMO_OTP}. Nothing was texted.`,
        };
      }
      return push(state, 'home');
    }
    case 'back': {
      if (state.sheet !== 'none') {
        return { ...state, sheet: 'none' };
      }
      if (state.stack.length === 0) {
        return state;
      }
      const stack = state.stack.slice(0, -1);
      const route = state.stack[state.stack.length - 1] ?? 'home';
      return { ...state, route, stack, notice: null };
    }
    case 'tab':
      if (state.route === action.tab && state.sheet === 'none') {
        return state;
      }
      return { ...state, route: action.tab, stack: [], sheet: 'none', notice: null };
    case 'openSafety':
      return push(state, 'safety');
    case 'openNotifications':
      return push(state, 'notifications');
    case 'openEditProfile':
      return push(state, 'editProfile');
    case 'openReport':
      return push(state, 'report');
    case 'openSearch':
      return push(state, 'search', { searchField: 'destination' });
    case 'focusField':
      return state.searchField === action.field ? state : { ...state, searchField: action.field };
    case 'search': {
      // Editing the text drops the saved destination: coordinates must always match the text.
      const chosen = state.placeId ? catalogPlaceById(state.placeId) : undefined;
      const keep = Boolean(chosen && chosen.name === action.query);
      return {
        ...state,
        query: action.query,
        searchField: 'destination',
        placeId: keep ? state.placeId : null,
        notice: null,
      };
    }
    case 'editPickupQuery': {
      const keep = state.pickupSet && action.query === state.pickupLabel;
      return {
        ...state,
        pickupQuery: action.query,
        searchField: 'pickup',
        pickupSet: keep,
        pickupLabel: keep ? state.pickupLabel : null,
        notice: null,
      };
    }
    case 'labelPickup':
      return state.pickupSet && state.pickupLabel === PINNED_LABEL
        ? { ...state, pickupLabel: action.label, pickupQuery: action.label }
        : state;
    case 'pickPickup':
      return {
        ...state,
        pickupSet: true,
        pickupLat: action.lat,
        pickupLng: action.lng,
        pickupLabel: action.label,
        pickupQuery: action.label,
        searchField: state.route === 'pickup' ? 'pickup' : 'destination',
        notice: null,
      };
    case 'pickPlace': {
      const place = catalogPlaceById(action.id);
      if (!place) {
        return state;
      }
      // Service-area restrictions temporarily disabled during development/testing.
      const quote = quoteBetween(
        state.pickupSet
          ? { lat: state.pickupLat, lng: state.pickupLng }
          : { lat: canonicalPickup.lat, lng: canonicalPickup.lng },
        place.id,
      );
      return push(state, state.schedule.pending ? 'schedule' : 'pickup', {
        searchField: 'destination',
        placeId: place.id,
        query: place.name,
        offerKobo: quote?.midpointKobo ?? state.offerKobo,
        fareTouched: false,
        tier: 'drop',
        hiddenOfferIds: [],
        offerId: null,
        agreedKobo: null,
      });
    }
    case 'setPickup':
      return {
        ...state,
        pickupSet: true,
        pickupLat: action.lat,
        pickupLng: action.lng,
        pickupLabel: PINNED_LABEL,
        pickupQuery: PINNED_LABEL,
        notice: null,
      };
    case 'setLandmark':
      return { ...state, landmark: action.note };
    case 'confirmPickup': {
      if (!state.placeId) {
        return { ...state, notice: 'Choose a destination first.' };
      }
      if (!state.pickupSet) {
        return {
          ...state,
          notice: 'Choose a pickup first. Search for an address, use your current location, or drag the map.',
        };
      }
      // Service-area restrictions temporarily disabled during development/testing.
      const from = { lat: state.pickupLat, lng: state.pickupLng };
      const quote = quoteBetween(from, state.placeId);
      return push(state, 'choose', {
        offerKobo: state.fareTouched ? state.offerKobo : (quote?.midpointKobo ?? state.offerKobo),
      });
    }
    case 'setTier': {
      if (action.tier === state.tier) {
        return state;
      }
      const quote = activeQuote(state);
      const offerKobo =
        action.tier === 'shared'
          ? (quote?.suggestedLowKobo ?? state.offerKobo)
          : (quote?.midpointKobo ?? state.offerKobo);
      return { ...state, tier: action.tier, offerKobo, fareTouched: true };
    }
    case 'stepFare': {
      const quote = activeQuote(state);
      const minKobo = quote?.minKobo ?? defaultCanonicalQuote().minKobo;
      const next = state.offerKobo + action.direction * FARE_STEP_KOBO;
      if (next < minKobo) {
        return {
          ...state,
          notice: `The lowest fare for this trip is ${formatNaira(minKobo)}.`,
        };
      }
      return { ...state, offerKobo: next, fareTouched: true, notice: null };
    }
    case 'openSchedule':
      // ZEOVA's schedule frame shows the route, so the destination comes
      // first: without a place, open search and land on schedule after it.
      if (state.placeId) {
        return push(state, 'schedule');
      }
      return push(state, 'search', {
        schedule: { ...state.schedule, pending: true },
        query: '',
      });
    case 'setSchedule':
      return { ...state, schedule: { ...state.schedule, ...action.patch } };
    case 'confirmSchedule':
      return push(state, state.placeId ? 'pickup' : 'search', {
        schedule: { ...state.schedule, active: true, pending: false },
        query: state.placeId ? state.query : '',
      });
    case 'request':
      if (!state.placeId) {
        return { ...state, notice: 'Choose a destination first.' };
      }
      return push(state, 'finding', { hiddenOfferIds: [], offerId: null });
    case 'showOffers':
      if (state.route !== 'finding') {
        return state;
      }
      return push(state, 'offers');
    case 'acceptOffer': {
      const offer = demoOffers(state.offerKobo).find((item) => item.id === action.id);
      if (!offer || state.hiddenOfferIds.includes(offer.id)) {
        return state;
      }
      return push(state, 'trip', {
        offerId: offer.id,
        agreedKobo: offer.amountKobo,
        tripPhase: 'arriving',
      });
    }
    case 'declineOffer': {
      const hiddenOfferIds = state.hiddenOfferIds.includes(action.id)
        ? state.hiddenOfferIds
        : [...state.hiddenOfferIds, action.id];
      const anyLeft = demoOffers(state.offerKobo).some(
        (offer) => !hiddenOfferIds.includes(offer.id),
      );
      return {
        ...state,
        hiddenOfferIds,
        notice: anyLeft ? null : 'No open offers left. Try raising your fare.',
      };
    }
    case 'reviseFare': {
      const chooseAt = state.stack.lastIndexOf('choose');
      const stack = chooseAt >= 0 ? state.stack.slice(0, chooseAt) : [];
      return {
        ...state,
        route: 'choose',
        stack,
        hiddenOfferIds: [],
        notice: null,
        sheet: 'none',
      };
    }
    case 'boarded':
      return state.tripPhase === 'arriving'
        ? { ...state, tripPhase: 'ontrip', notice: null }
        : state;
    case 'endTrip':
      return state.tripPhase === 'ontrip' ? { ...state, tripPhase: 'cash', notice: null } : state;
    case 'paid':
      return state.tripPhase === 'cash' ? push(state, 'rate', { tripPhase: 'cash' }) : state;
    case 'setStars':
      return { ...state, stars: action.stars, notice: null };
    case 'toggleTag': {
      const tags = state.tags.includes(action.tag)
        ? state.tags.filter((tag) => tag !== action.tag)
        : [...state.tags, action.tag];
      return { ...state, tags };
    }
    case 'finish': {
      if (state.stars < 1) {
        return { ...state, notice: 'Choose a star rating first.' };
      }
      const place = state.placeId ? catalogPlaceById(state.placeId) : undefined;
      const trip: EarningTrip = {
        id: `sample-${state.past.length + 1}`,
        route: `${state.pickupLabel ?? 'Pickup'} → ${place?.name ?? 'Destination'}`,
        fareKobo: state.agreedKobo ?? state.offerKobo,
        when: 'Now',
      };
      return {
        ...initialV2State(),
        national: state.national,
        route: 'home',
        past: [trip, ...state.past],
        userLat: state.userLat,
        userLng: state.userLng,
        userLocated: state.userLocated,
      };
    }
    case 'signOut':
      return initialV2State();
    case 'openRider':
      return push(state, 'rider');
    case 'setRiderOnline':
      return { ...state, riderOnline: action.online };
    case 'setPassengers':
      return { ...state, passengers: Math.max(0, Math.min(3, action.count)) };
    case 'setUser':
      return action.located
        ? {
            ...state,
            userLat: action.lat,
            userLng: action.lng,
            userLocated: true,
            notice: null,
          }
        : {
            ...state,
            notice:
              'Location access was denied or unavailable. Enter your pickup address manually.',
          };
    default:
      return state;
  }
}
