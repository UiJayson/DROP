import { maskNigerianPhone, passengerProfile, pickup, placeById } from '@drop/shared';

import { selectedOffer, type PassengerState } from '../flow';

const KEY = 'drop.demo.v1';

export type DemoTrip = {
  id: string;
  when: string;
  from: string;
  to: string;
  placeId: string;
  fareKobo: number;
  rider: string;
  stars: number;
};

export type DemoPrefs = {
  trustedName: string;
  trustedPhone: string;
};

export type DemoUser = {
  name: string;
  phone: string;
  phoneMask: string;
};

export type DemoData = {
  user: DemoUser | null;
  history: DemoTrip[];
  prefs: DemoPrefs;
  trip: PassengerState | null;
  pickupId: string;
};

type Memory = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

const memory = new Map<string, string>();
const memoryStore: Memory = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => {
    memory.set(key, value);
  },
  removeItem: (key) => {
    memory.delete(key);
  },
};

function browserStore(): Memory {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    // Private mode can throw. The demo keeps working in memory.
  }
  return memoryStore;
}

export function emptyDemo(): DemoData {
  return {
    user: null,
    history: [],
    prefs: { trustedName: '', trustedPhone: '' },
    trip: null,
    pickupId: 'festac',
  };
}

export function loadDemo(): DemoData {
  const raw = browserStore().getItem(KEY);
  if (!raw) {
    const seeded = emptyDemo();
    saveDemo(seeded);
    return seeded;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<DemoData>;
    return {
      ...emptyDemo(),
      ...parsed,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      prefs: { trustedName: '', trustedPhone: '', ...parsed.prefs },
      pickupId: parsed.pickupId || 'festac',
    };
  } catch {
    return emptyDemo();
  }
}

export function saveDemo(data: DemoData) {
  browserStore().setItem(KEY, JSON.stringify(data));
}

export function resetDemo() {
  browserStore().removeItem(KEY);
  memory.clear();
}

export function demoUser(phone: string, name: string): DemoUser {
  return {
    phone,
    name: name.trim() || passengerProfile.name,
    phoneMask: maskNigerianPhone(phone),
  };
}

export function tripSnapshot(state: PassengerState): PassengerState | null {
  if (state.route === 'home' || state.route === 'quiet' || state.route === 'search') {
    return null;
  }
  return state;
}

/** Build a history row from a finished demo trip. Uses the real pickup label. */
export function historyTripFromState(
  state: PassengerState,
  fromTitle: string = pickup.title,
): DemoTrip {
  const placeId = state.placeId && state.placeId !== 'live' ? state.placeId : 'alaba';
  const place = placeById(placeId);
  const offer = selectedOffer(state);
  return {
    id: `trip-${placeId}-${offer?.amountKobo ?? state.offerKobo}`,
    when: 'Just now',
    from: fromTitle.trim() || pickup.title,
    to: place?.name ?? placeId,
    placeId,
    fareKobo: offer?.amountKobo ?? state.offerKobo,
    rider: offer?.name ?? 'Rider',
    stars: state.stars,
  };
}
