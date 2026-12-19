import type { MutableRefObject } from 'react';

import type { LngLat, RoadRouteRequester } from './route';

export type V2MapMode = 'browse' | 'pickup' | 'trip';

export type V2MapHandle = {
  zoomBy: (delta: number) => void;
  locate: (point: LngLat) => void;
  panBy: (x: number, y: number) => void;
};

export type V2MapProps = {
  mode: V2MapMode;
  user: LngLat;
  pickup: LngLat;
  dropoff: LngLat | null;
  dropoffLabel: string | null;
  sheetHeight: number;
  showWalk: boolean;
  showRoute: boolean;
  showKekes: boolean;
  showRadar: boolean;
  dimmed: boolean;
  onCenter: (point: LngLat) => void;
  onRoute: (kind: 'road' | 'straight' | 'none') => void;
  mapRef: MutableRefObject<V2MapHandle | null>;
  requestRoadRoute?: RoadRouteRequester;
};
