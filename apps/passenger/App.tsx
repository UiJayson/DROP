import { DropFonts } from '@drop/ui';
import { useEffect } from 'react';

import { PassengerRoot } from './src/PassengerRoot';
import { DemoApp } from './src/demo/DemoApp';
import {
  isFlowPrototype,
  isIsolatedV2Demo,
  isLegacyDemo,
  isLegacyPassenger,
  passengerSupabaseConfigured,
} from './src/mode';
import { FlowPrototype } from './src/prototype/FlowPrototype';
import { initSentry } from './src/sentry';
import { DesignV2Gate } from './src/v2/gate';
import { LiveDesignV2Gate } from './src/v2/live-gate';

export default function App() {
  useEffect(() => {
    void initSentry();
  }, []);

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

  if (isIsolatedV2Demo() || !passengerSupabaseConfigured()) {
    return <DesignV2Gate demo />;
  }

  return <LiveDesignV2Gate />;
}
