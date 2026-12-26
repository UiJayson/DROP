import { DropFonts } from '@drop/ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { v2Color } from './src/v2/tokens';

import { PassengerRoot } from './src/PassengerRoot';
import { DemoApp } from './src/demo/DemoApp';
import {
  isFlowPrototype,
  isIsolatedV2Demo,
  isLegacyDemo,
  isLegacyPassenger,
  passengerShareToken,
  passengerSupabaseConfigured,
} from './src/mode';
import { FlowPrototype } from './src/prototype/FlowPrototype';
import { initSentry } from './src/sentry';
import { DesignV2Gate } from './src/v2/gate';
import { LiveDesignV2Gate } from './src/v2/live-gate';
import { ShareTripScreen } from './src/v2/ShareTripScreen';
import { WebFirstGate } from './src/web/gate';

export default function App() {
  useEffect(() => {
    void initSentry();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const id = 'drop-focus-style';
    if (document.getElementById(id)) {
      return;
    }
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
      :focus-visible { outline: 1.5px solid rgba(16, 16, 16, 0.24); outline-offset: 2px; }
      input:focus, input:focus-visible, textarea:focus, textarea:focus-visible { outline: none; box-shadow: none; }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          transition-duration: 0.01ms !important;
        }
      }
    `;
    document.head.appendChild(style);
  }, []);

  const shareToken = passengerShareToken();
  if (shareToken) {
    return <ShareTripScreen token={shareToken} />;
  }

  if (isLegacyPassenger()) {
    return (
      <DropFonts>
        <PassengerRoot />
      </DropFonts>
    );
  }

  if (isFlowPrototype()) {
    return (
      <DropFonts>
        <FlowPrototype />
      </DropFonts>
    );
  }

  if (isLegacyDemo()) {
    return (
      <SafeAreaProvider>
        <DropFonts>
          <DemoApp />
        </DropFonts>
      </SafeAreaProvider>
    );
  }

  if (isIsolatedV2Demo()) {
    return <DesignV2Gate demo />;
  }

  // GitHub Pages and local web without keys open the web-first product.
  // Live Supabase stays behind LiveDesignV2Gate when keys are present.
  if (!passengerSupabaseConfigured()) {
    return <WebFirstGate />;
  }

  return <LiveDesignV2Gate />;
}
