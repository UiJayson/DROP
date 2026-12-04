import { readInitialScreen, useStackBack } from '@drop/ui';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react';

import { useBooking } from './booking';
import {
  passengerReducer,
  passengerRoutes,
  passengerStackDepth,
  seedPassenger,
  type PassengerAction,
  type PassengerRoute,
  type PassengerState,
} from './flow';

type PassengerApi = {
  state: PassengerState;
  dispatch: Dispatch<PassengerAction>;
};

const PassengerContext = createContext<PassengerApi | null>(null);

export function PassengerProvider({
  children,
  seedRoute,
  seedState,
  suspendAutoOffers = false,
  manageBack = true,
}: {
  children: ReactNode;
  /** Demo page only. Production leaves this unset and reads the URL. */
  seedRoute?: PassengerRoute;
  /** Demo page only. A saved trip to resume. Production leaves this unset. */
  seedState?: PassengerState;
  /** Demo page only. Production still reveals offers on its own timer. */
  suspendAutoOffers?: boolean;
  /**
   * When false, the parent (demo shell) owns browser / Android back so panels
   * can sit above the booking stack.
   */
  manageBack?: boolean;
}) {
  const booking = useBooking();
  const initial = seedRoute ?? seedState?.route ?? readInitialScreen(passengerRoutes, 'home');
  const [state, dispatch] = useReducer(
    passengerReducer,
    { route: initial, saved: seedState },
    (boot: { route: PassengerRoute; saved?: PassengerState }) =>
      boot.saved ?? seedPassenger(boot.route),
  );
  const autoTried = useRef<string | null>(null);

  const onBack = useCallback(() => {
    if (booking.enabled && (state.route === 'searching' || state.route === 'offers')) {
      void booking.cancel().then(() => dispatch({ type: 'back' }));
      return;
    }
    dispatch({ type: 'back' });
  }, [booking, state.route]);

  useStackBack(manageBack ? passengerStackDepth(state.route) : 0, onBack);

  useEffect(() => {
    if (suspendAutoOffers || booking.enabled) {
      return undefined;
    }
    if (!state.live || state.route !== 'searching') {
      return undefined;
    }
    const timer = setTimeout(() => {
      dispatch({ type: 'showOffers' });
    }, 1100);
    return () => clearTimeout(timer);
  }, [booking.enabled, state.live, state.route, suspendAutoOffers]);

  useEffect(() => {
    if (!booking.enabled || !booking.chosen) {
      return undefined;
    }
    if (
      state.route === 'arriving' ||
      state.route === 'trip' ||
      state.route === 'cash' ||
      state.route === 'rate'
    ) {
      return undefined;
    }
    dispatch({ type: 'lockLiveOffer', id: booking.chosen.offerId });
    return undefined;
  }, [booking.chosen, booking.enabled, dispatch, state.route]);

  useEffect(() => {
    if (!booking.enabled || state.route !== 'searching') {
      return undefined;
    }
    const open = booking.offers.filter((offer) => offer.status === 'open');
    if (open.length === 0) {
      return undefined;
    }
    if (state.autoAccept) {
      const match = open.find((offer) => offer.kind === 'accept');
      if (!match || autoTried.current === match.id) {
        return undefined;
      }
      autoTried.current = match.id;
      void booking.select(match.id).then((ok) => {
        if (ok) {
          dispatch({ type: 'lockLiveOffer', id: match.id });
        }
      });
      return undefined;
    }
    dispatch({ type: 'showOffers' });
    return undefined;
  }, [booking, state.autoAccept, state.route]);

  return (
    <PassengerContext.Provider value={{ state, dispatch }}>{children}</PassengerContext.Provider>
  );
}

export function usePassenger(): PassengerApi {
  const value = useContext(PassengerContext);
  if (!value) {
    throw new Error('usePassenger must be used inside PassengerProvider');
  }
  return value;
}
