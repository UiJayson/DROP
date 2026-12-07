import { DropFonts } from '@drop/ui';
import { useEffect } from 'react';

import { PassengerRoot } from './src/PassengerRoot';
import { FlowPrototype, isFlowPrototype } from './src/prototype/FlowPrototype';
import { initSentry } from './src/sentry';
import { DesignV2Gate, isDesignV2 } from './src/v2/gate';

export default function App() {
  useEffect(() => {
    void initSentry();
  }, []);

  if (isDesignV2()) {
    return <DesignV2Gate />;
  }

  return <DropFonts>{isFlowPrototype() ? <FlowPrototype /> : <PassengerRoot />}</DropFonts>;
}
