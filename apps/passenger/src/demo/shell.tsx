import { pickup, placeById } from '@drop/shared';
import { createContext, useContext, type ReactNode } from 'react';

import type { DemoTrip } from './store';

export type DemoPanel =
  | 'app'
  | 'account'
  | 'settings'
  | 'history'
  | 'safety'
  | 'notifications'
  | 'editProfile'
  | 'tripDetail';

type Shell = {
  panel: DemoPanel;
  history: DemoTrip[];
  tripDetailId: string | null;
  open: (panel: DemoPanel, tripId?: string) => void;
  close: () => void;
  backPanel: () => void;
};

const ShellContext = createContext<Shell | null>(null);

export function DemoShellProvider({ value, children }: { value: Shell; children: ReactNode }) {
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useDemoShell(): Shell | null {
  return useContext(ShellContext);
}

/** Panel depth on top of the booking stack (for browser / Android back). */
export function demoPanelDepth(panel: DemoPanel): number {
  switch (panel) {
    case 'app':
      return 0;
    case 'account':
    case 'safety':
    case 'notifications':
      return 1;
    case 'settings':
    case 'history':
    case 'editProfile':
      return 2;
    case 'tripDetail':
      return 3;
    default:
      return 0;
  }
}

/** Parent panel when backing out of a stacked account screen. */
export function parentDemoPanel(panel: DemoPanel): DemoPanel {
  switch (panel) {
    case 'settings':
    case 'history':
    case 'editProfile':
      return 'account';
    case 'tripDetail':
      return 'history';
    default:
      return 'app';
  }
}

export type DemoPoint = { title: string; lat: number; lng: number };

const PlaceContext = createContext<{
  point: DemoPoint;
  setPickup: (id: string) => void;
} | null>(null);

export function DemoPlaceProvider({
  pickupId,
  onPickup,
  children,
}: {
  pickupId: string;
  onPickup: (id: string) => void;
  children: ReactNode;
}) {
  const place = pickupId === 'festac' ? null : placeById(pickupId);
  const point: DemoPoint = place
    ? { title: place.name, lat: place.lat, lng: place.lng }
    : { title: pickup.title, lat: pickup.lat, lng: pickup.lng };
  return (
    <PlaceContext.Provider value={{ point, setPickup: onPickup }}>{children}</PlaceContext.Provider>
  );
}

export function useDemoPoint(): DemoPoint | null {
  return useContext(PlaceContext)?.point ?? null;
}

export function useSetDemoPickup(): ((id: string) => void) | null {
  return useContext(PlaceContext)?.setPickup ?? null;
}
