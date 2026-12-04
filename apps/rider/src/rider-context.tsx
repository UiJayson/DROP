import { readInitialScreen, useStackBack } from '@drop/ui';
import {
  createContext,
  useCallback,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';

import {
  riderReducer,
  riderRoutes,
  riderStackDepth,
  seedRider,
  type RiderAction,
  type RiderRoute,
  type RiderState,
  type Seats,
} from './flow';

type RiderApi = {
  state: RiderState;
  dispatch: Dispatch<RiderAction>;
};

const RiderContext = createContext<RiderApi | null>(null);

export function RiderProvider({
  startOffline = false,
  initialSeats,
  seedRoute,
  children,
}: {
  startOffline?: boolean;
  initialSeats?: Seats;
  /** Demo page only. Production leaves this unset and reads the URL. */
  seedRoute?: RiderRoute;
  children: ReactNode;
}) {
  const initial = seedRoute ?? (startOffline ? 'offline' : readInitialScreen(riderRoutes, 'home'));
  const [state, dispatch] = useReducer(
    riderReducer,
    { route: initial, seats: initialSeats },
    (seed: { route: (typeof riderRoutes)[number]; seats?: Seats }) =>
      seedRider(seed.route, seed.seats),
  );

  const onBack = useCallback(() => {
    switch (state.route) {
      case 'earnings':
        dispatch({ type: 'closeEarnings' });
        return;
      case 'counter':
        dispatch({ type: 'backToRequest' });
        return;
      case 'request':
      case 'waiting':
        dispatch({ type: 'skip' });
        return;
      case 'heading':
      case 'pin':
      case 'trip':
      case 'cash':
      case 'rate':
        dispatch({ type: 'goHome' });
        return;
      default:
        return;
    }
  }, [state.route]);

  useStackBack(riderStackDepth(state.route), onBack);

  return <RiderContext.Provider value={{ state, dispatch }}>{children}</RiderContext.Provider>;
}

export function useRider(): RiderApi {
  const value = useContext(RiderContext);
  if (!value) {
    throw new Error('useRider must be used inside RiderProvider');
  }
  return value;
}
