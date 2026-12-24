import type { ReactNode } from 'react';

/** Native builds do not load the browser Maps JavaScript API. */
export function GoogleMapsRoot({ children }: { children: ReactNode }) {
  return children;
}
