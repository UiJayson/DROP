import type { Place, PrototypeOffer, ServerFareQuote } from '@drop/shared';
import type { Dispatch } from 'react';

import type { V2Action, V2State } from './flow';

export type RouteKind = 'road' | 'straight' | 'none';

export type V2Mode = 'demo' | 'live';

export type V2Api = {
  state: V2State;
  dispatch: Dispatch<V2Action>;
  routeKind: RouteKind;
  onSheet: (height: number) => void;
  top: number;
  bottom: number;
  mode: V2Mode;
  places: readonly Place[];
  pickupTitle: string;
  pickupArea: string;
  pin: string | null;
  zoneLabel: string;
  quote: Pick<
    ServerFareQuote,
    'minKobo' | 'midpointKobo' | 'suggestedLowKobo' | 'suggestedHighKobo' | 'distanceM'
  > | null;
  liveOffers: readonly PrototypeOffer[];
  riderName: string | null;
  riderPlate: string | null;
  riderColour: string | null;
  pinLocked?: boolean;
  riderPhone?: string | null;
  tripId?: string | null;
  alreadyRated?: boolean;
  supportPhone?: string | null;
  onRaiseFare?: () => void;
  onKeepWaiting?: () => void;
  onLocate?: () => void;
  pickupSuggestions?: readonly Place[];
  searchStatus?: 'idle' | 'loading' | 'error';
  onSelectPickupPlace?: (place: Place) => void;
};
