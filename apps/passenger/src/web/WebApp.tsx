import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GlassProvider } from '../components/glassyui/glass-provider';
import { v2FontFaces } from '../v2/fonts';
import { v2Color } from '../v2/tokens';
import { AdminWeb } from './AdminWeb';
import { PassengerWeb } from './PassengerWeb';
import { AppPreferencesProvider, useAppPrefs } from './preferences';
import { RiderWeb } from './RiderWeb';
import { readWebSurface, type WebSurface } from './surface';

function restoreSpaPath() {
  if (typeof sessionStorage === 'undefined' || typeof history === 'undefined') {
    return;
  }
  const stored = sessionStorage.getItem('drop-spa-path');
  if (!stored) {
    return;
  }
  sessionStorage.removeItem('drop-spa-path');
  history.replaceState(null, '', stored);
}

export function WebApp() {
  const [ready] = useFonts(v2FontFaces);
  if (!ready) {
    return <View style={styles.boot} />;
  }
  return (
    <SafeAreaProvider>
      <GlassProvider defaultTheme="light">
        <AppPreferencesProvider>
          <WebShell />
        </AppPreferencesProvider>
      </GlassProvider>
    </SafeAreaProvider>
  );
}

function WebShell() {
  const { palette } = useAppPrefs();
  const [surface, setSurface] = useState<WebSurface>(() => {
    restoreSpaPath();
    return readWebSurface();
  });

  useEffect(() => {
    const onPop = () => setSurface(readWebSurface());
    globalThis.addEventListener?.('popstate', onPop);
    return () => globalThis.removeEventListener?.('popstate', onPop);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: palette.canvas }]} testID="web-root">
      <View style={styles.body}>
        {surface === 'passenger' ? <PassengerWeb /> : null}
        {surface === 'rider' ? <RiderWeb /> : null}
        {surface === 'admin' ? <AdminWeb /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, backgroundColor: v2Color.canvas },
  root: { flex: 1, backgroundColor: v2Color.canvas },
  body: { flex: 1 },
});
