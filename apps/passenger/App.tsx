import { DropFonts } from '@drop/ui';
import { useEffect } from 'react';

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
      <DropFonts>
        <DemoApp />
      </DropFonts>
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
