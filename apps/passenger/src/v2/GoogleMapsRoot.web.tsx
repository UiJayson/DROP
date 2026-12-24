import { APIProvider } from '@vis.gl/react-google-maps';
import type { ReactNode } from 'react';

import { readGoogleMapsBrowserKey } from './google-maps-config';

/** Loads the Maps JavaScript API once when a browser key is present. */
export function GoogleMapsRoot({ children }: { children: ReactNode }) {
  const apiKey = readGoogleMapsBrowserKey();
  if (!apiKey) {
    return children;
  }
  return <APIProvider apiKey={apiKey}>{children}</APIProvider>;
}
