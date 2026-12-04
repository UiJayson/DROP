import type { Dispatch } from 'react';

import type { V2Action, V2State } from './flow';

export type RouteKind = 'road' | 'straight' | 'none';

export type V2Api = {
  state: V2State;
  dispatch: Dispatch<V2Action>;
  routeKind: RouteKind;
  onSheet: (height: number) => void;
  top: number;
  bottom: number;
};
