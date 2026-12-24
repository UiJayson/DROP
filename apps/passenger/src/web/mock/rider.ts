import { mockIncoming, mockRiders, mockTrips, type MockRequest, type MockRider } from './data';

export type RiderTripPhase = 'idle' | 'pickup' | 'arrived' | 'ontrip' | 'cash';

export type RiderDemoState = {
  online: boolean;
  seats: number;
  requests: MockRequest[];
  active: MockRequest | null;
  agreedKobo: number | null;
  phase: RiderTripPhase;
  counterKobo: number;
  notice: string | null;
  profile: MockRider;
  earnedKobo: number;
  history: { id: string; route: string; fareKobo: number; when: string }[];
};

export type RiderDemoAction =
  | { type: 'toggleOnline' }
  | { type: 'setSeats'; seats: number }
  | { type: 'accept'; id: string }
  | { type: 'decline'; id: string }
  | { type: 'openCounter'; id: string }
  | { type: 'setCounter'; kobo: number }
  | { type: 'sendCounter' }
  | { type: 'arrived' }
  | { type: 'startTrip' }
  | { type: 'endTrip' }
  | { type: 'cashReceived' }
  | { type: 'notice'; message: string | null };

const self = mockRiders[0]!;

export function initialRiderDemo(): RiderDemoState {
  return {
    online: true,
    seats: 0,
    requests: mockIncoming.map((item) => ({ ...item })),
    active: null,
    agreedKobo: null,
    phase: 'idle',
    counterKobo: mockIncoming[0]?.offerKobo ?? 75_000,
    notice: null,
    profile: { ...self, documents: self.documents.map((doc) => ({ ...doc })) },
    earnedKobo: mockTrips
      .filter((trip) => trip.status === 'completed')
      .reduce((sum, trip) => sum + trip.fareKobo, 0),
    history: mockTrips
      .filter((trip) => trip.status === 'completed')
      .map((trip) => ({
        id: trip.id,
        route: `${trip.pickup} → ${trip.dropoff}`,
        fareKobo: trip.fareKobo,
        when: trip.when,
      })),
  };
}

function takeRequest(state: RiderDemoState, id: string): MockRequest | undefined {
  return state.requests.find((item) => item.id === id);
}

export function riderDemoReducer(state: RiderDemoState, action: RiderDemoAction): RiderDemoState {
  switch (action.type) {
    case 'notice':
      return { ...state, notice: action.message };
    case 'toggleOnline':
      if (state.phase !== 'idle') {
        return { ...state, notice: 'Finish the sample trip before going offline.' };
      }
      return { ...state, online: !state.online, notice: null };
    case 'setSeats':
      return { ...state, seats: Math.max(0, Math.min(3, action.seats)) };
    case 'accept': {
      if (!state.online) {
        return { ...state, notice: 'Go online to accept a sample DROP.' };
      }
      const request = takeRequest(state, action.id);
      if (!request) {
        return state;
      }
      return {
        ...state,
        active: request,
        agreedKobo: request.offerKobo,
        phase: 'pickup',
        requests: state.requests.filter((item) => item.id !== action.id),
        notice: 'Sample accept. The passenger is not notified.',
      };
    }
    case 'decline':
      return {
        ...state,
        requests: state.requests.filter((item) => item.id !== action.id),
        notice: 'Sample request declined. Nothing was sent.',
      };
    case 'openCounter': {
      const request = takeRequest(state, action.id);
      return request ? { ...state, counterKobo: request.offerKobo + 10_000, notice: null } : state;
    }
    case 'setCounter':
      return { ...state, counterKobo: Math.max(30_000, action.kobo) };
    case 'sendCounter':
      return {
        ...state,
        notice: `Sample counter of ₦${Math.round(state.counterKobo / 100)} stays on this screen. No passenger sees it.`,
      };
    case 'arrived':
      return state.phase === 'pickup' ? { ...state, phase: 'arrived', notice: null } : state;
    case 'startTrip':
      return state.phase === 'arrived' ? { ...state, phase: 'ontrip', notice: null } : state;
    case 'endTrip':
      return state.phase === 'ontrip' ? { ...state, phase: 'cash', notice: null } : state;
    case 'cashReceived': {
      if (state.phase !== 'cash' || !state.active || state.agreedKobo == null) {
        return state;
      }
      const fare = state.agreedKobo;
      return {
        ...state,
        phase: 'idle',
        active: null,
        agreedKobo: null,
        earnedKobo: state.earnedKobo + fare,
        history: [
          {
            id: `earn-${state.history.length + 1}`,
            route: `${state.active.pickup} → ${state.active.dropoff}`,
            fareKobo: fare,
            when: 'Now',
          },
          ...state.history,
        ],
        notice: 'Sample cash recorded on this device only. Nothing was paid out.',
      };
    }
    default:
      return state;
  }
}
