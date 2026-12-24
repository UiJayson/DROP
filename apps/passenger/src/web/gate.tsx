import { useEffect, useState, type ComponentType } from 'react';
import { View } from 'react-native';

export function WebFirstGate() {
  const [Screen, setScreen] = useState<ComponentType | null>(null);

  useEffect(() => {
    let live = true;
    void import('./WebApp').then((mod) => {
      if (live) {
        setScreen(() => mod.WebApp);
      }
    });
    return () => {
      live = false;
    };
  }, []);

  if (!Screen) {
    return <View style={{ flex: 1, backgroundColor: '#F8F9FA' }} />;
  }
  return <Screen />;
}
