import { BricolageGrotesque_400Regular } from '@expo-google-fonts/bricolage-grotesque/400Regular';
import { BricolageGrotesque_500Medium } from '@expo-google-fonts/bricolage-grotesque/500Medium';
import { BricolageGrotesque_600SemiBold } from '@expo-google-fonts/bricolage-grotesque/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fontStyle } from '../v2/chrome';
import { v2Color, v2Font, v2Layout, v2Radius } from '../v2/tokens';
import { AdminWeb } from './AdminWeb';
import { PassengerWeb } from './PassengerWeb';
import { RiderWeb } from './RiderWeb';
import { DEMO_BANNER } from './mock/data';
import { readWebSurface, surfaceHref, type WebSurface } from './surface';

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
  const [ready] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
  });
  if (!ready) {
    return <View style={styles.boot} />;
  }
  return (
    <SafeAreaProvider>
      <WebShell />
    </SafeAreaProvider>
  );
}

function WebShell() {
  const { width } = useWindowDimensions();
  const compact = width < v2Layout.bpTablet;
  const [surface, setSurface] = useState<WebSurface>(() => {
    restoreSpaPath();
    return readWebSurface();
  });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onPop = () => setSurface(readWebSurface());
    globalThis.addEventListener?.('popstate', onPop);
    return () => globalThis.removeEventListener?.('popstate', onPop);
  }, []);

  function go(next: WebSurface) {
    setSurface(next);
    setMenuOpen(false);
    if (typeof history !== 'undefined') {
      history.pushState(null, '', surfaceHref(next));
    }
  }

  return (
    <View style={styles.root} testID="web-root">
      <View style={styles.banner} testID="web-demo-banner">
        <Text style={styles.bannerText}>{DEMO_BANNER}</Text>
      </View>
      <View style={styles.nav}>
        <View style={styles.navInner}>
          <Pressable
            accessibilityRole="button"
            testID="web-wordmark"
            onPress={() => go('passenger')}
            style={styles.wordmarkWrap}
          >
            <Text style={styles.wordmark}>DROP</Text>
          </Pressable>
          {compact ? (
            <Pressable
              accessibilityRole="button"
              testID="web-menu"
              accessibilityState={{ expanded: menuOpen }}
              onPress={() => setMenuOpen((open) => !open)}
              style={styles.menuBtn}
            >
              <Text style={fontStyle('label', 'semibold')}>{menuOpen ? 'Close' : 'Menu'}</Text>
            </Pressable>
          ) : (
            <View style={styles.switcher} testID="web-switcher">
              {(
                [
                  ['passenger', 'Passenger'],
                  ['rider', 'Rider'],
                  ['admin', 'Ops'],
                ] as const
              ).map(([id, label]) => {
                const on = surface === id;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    testID={`web-surface-${id}`}
                    onPress={() => go(id)}
                    style={[styles.switchItem, on && styles.switchItemOn]}
                  >
                    <Text style={fontStyle('label', 'semibold', on ? v2Color.onInk : v2Color.text)}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
        {compact && menuOpen ? (
          <View style={styles.menu} testID="web-menu-panel">
            {(
              [
                ['passenger', 'Passenger'],
                ['rider', 'Rider'],
                ['admin', 'Ops'],
              ] as const
            ).map(([id, label]) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                testID={`web-surface-${id}`}
                onPress={() => go(id)}
                style={styles.menuItem}
              >
                <Text style={fontStyle('body', 'semibold')}>{label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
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
  banner: {
    backgroundColor: v2Color.ink,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  bannerText: {
    color: v2Color.onInk,
    textAlign: 'center',
    fontSize: 12,
    fontFamily: v2Font.semibold,
  },
  nav: {
    backgroundColor: v2Color.bg,
    borderBottomWidth: 1,
    borderBottomColor: v2Color.line,
    zIndex: 20,
  },
  navInner: {
    minHeight: 64,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: v2Layout.container,
    width: '100%',
    alignSelf: 'center',
  },
  wordmarkWrap: { paddingVertical: 8 },
  wordmark: {
    fontFamily: v2Font.bold,
    fontWeight: 'normal',
    fontSize: 21,
    letterSpacing: -1.1,
    color: v2Color.ink,
  },
  switcher: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: v2Color.fill,
    borderRadius: v2Radius.pill,
    padding: 4,
  },
  switchItem: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchItemOn: { backgroundColor: v2Color.ink },
  menuBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: v2Radius.pill,
    borderWidth: 1,
    borderColor: v2Color.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: {
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: v2Color.bg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: v2Color.line,
    overflow: 'hidden',
  },
  menuItem: { paddingHorizontal: 16, paddingVertical: 14 },
  body: { flex: 1 },
});
