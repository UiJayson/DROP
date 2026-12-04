import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { V2MapProps } from './MapStage.types';
import { v2Color, v2Font } from './tokens';

/** Native fallback. The prototype's map is the web MapLibre view. */
export function MapStage({ mapRef }: V2MapProps) {
  useEffect(() => {
    const handle = {
      zoomBy: () => undefined,
      locate: () => undefined,
      panBy: () => undefined,
    };
    mapRef.current = handle;
    return () => {
      mapRef.current = null;
    };
  }, [mapRef]);
  return (
    <View style={styles.fallback} testID="v2-map-failed">
      <Text style={styles.text}>The detailed map opens in the web preview.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#EFEDE8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  text: {
    fontFamily: v2Font.medium,
    fontWeight: 'normal',
    color: v2Color.textSecondary,
    textAlign: 'center',
  },
});
