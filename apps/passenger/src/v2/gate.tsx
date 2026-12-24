import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';

export { isDesignV2 } from './flag';

export function DesignV2Gate({ demo = true }: { demo?: boolean }) {
  const [Screen, setScreen] = useState<ComponentType<{ demo?: boolean }> | null>(null);

  useEffect(() => {
    let live = true;
    void import('./DesignV2').then((mod) => {
      if (live) {
        setScreen(() => mod.DesignV2);
      }
    });
    return () => {
      live = false;
    };
  }, []);

  if (!Screen) {
    return <View style={{ flex: 1, backgroundColor: '#F8F9FA' }} />;
  }
  return <Screen demo={demo} />;
}
