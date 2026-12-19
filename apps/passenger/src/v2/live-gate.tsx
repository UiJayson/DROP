import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';

export function LiveDesignV2Gate() {
  const [Screen, setScreen] = useState<ComponentType | null>(null);

  useEffect(() => {
    let live = true;
    void import('./LiveDesignV2').then((mod) => {
      if (live) {
        setScreen(() => mod.LiveDesignV2);
      }
    });
    return () => {
      live = false;
    };
  }, []);

  if (!Screen) {
    return <View style={{ flex: 1, backgroundColor: '#F4F4F5' }} />;
  }
  return <Screen />;
}
