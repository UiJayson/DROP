import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Syne_700Bold, Syne_800ExtraBold } from '@expo-google-fonts/syne';
import { colors, radii, spacing } from '@drop/ui-tokens';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { installWebFonts } from './fonts';
import { prefersStaticMotion } from './routing';

const MotionContext = createContext(false);

export function useReduceMotion(): boolean {
  return useContext(MotionContext);
}

export function AppShell({
  children,
  background,
  statusBarStyle = 'light',
}: {
  children: ReactNode;
  /** Solid shell fill. Omit it to use the shared page gradient. */
  background?: string;
  /** Status bar icon style matching the background. Defaults to 'light'. */
  statusBarStyle?: 'light' | 'dark';
}) {
  const [fontsLoaded, fontError] = useFonts({
    Syne_700Bold,
    Syne_800ExtraBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const fontsReady = Platform.OS === 'web' || fontsLoaded || fontError != null;
  const [reduce, setReduce] = useState(prefersStaticMotion);

  if (Platform.OS === 'web') {
    installWebFonts();
  }

  useEffect(() => {
    if (prefersStaticMotion()) {
      return undefined;
    }
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) {
          setReduce(value);
        }
      })
      .catch(() => {
        // Accessibility queries are optional.
      });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const column = (
    <>
      <StatusBar style={statusBarStyle} />
      <View style={[styles.column, background ? { backgroundColor: background } : null]}>
        {fontsReady ? children : null}
      </View>
    </>
  );

  return (
    <SafeAreaProvider>
      <MotionContext.Provider value={reduce}>
        {background ? (
          <View style={[styles.root, { backgroundColor: background }]}>{column}</View>
        ) : (
          <LinearGradient
            colors={[colors.gradTop, colors.gradMid, colors.gradBottom]}
            locations={[0, 0.52, 1]}
            style={styles.root}
          >
            {column}
          </LinearGradient>
        )}
      </MotionContext.Provider>
    </SafeAreaProvider>
  );
}

export function Screen({
  children,
  testID,
  padded = false,
}: {
  children: ReactNode;
  testID: string;
  padded?: boolean;
}) {
  return (
    <LinearGradient
      colors={[colors.gradTop, colors.gradMid, colors.gradBottom]}
      locations={[0, 0.52, 1]}
      style={[styles.screen, padded && styles.padded]}
      testID={testID}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    backgroundColor: 'transparent',
  },
  screen: {
    flex: 1,
  },
  padded: {
    padding: spacing.md,
  },
  sheet: {
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.sm,
  },
});

export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      colors={[colors.gradSheetTop, colors.gradSheetBottom]}
      style={[styles.sheet, style]}
    >
      {children}
    </LinearGradient>
  );
}

export const sheetRadius = radii.sheet;
