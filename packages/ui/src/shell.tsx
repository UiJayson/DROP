import { colors, radii, spacing } from '@drop/ui-tokens';
import { StatusBar } from 'expo-status-bar';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { prefersStaticMotion } from './routing';

const MotionContext = createContext(false);

export function useReduceMotion(): boolean {
  return useContext(MotionContext);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [reduce, setReduce] = useState(prefersStaticMotion);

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

  return (
    <SafeAreaProvider>
      <MotionContext.Provider value={reduce}>
        <View style={styles.root}>
          <StatusBar style="light" />
          <View style={styles.column}>{children}</View>
        </View>
      </MotionContext.Provider>
    </SafeAreaProvider>
  );
}

export function Screen({
  children,
  testID,
  padded = false,
  tone = 'app',
}: {
  children: ReactNode;
  testID: string;
  padded?: boolean;
  tone?: 'app' | 'vanta';
}) {
  // Both tones share the one flat canvas. `tone` stays for older call sites.
  void tone;
  return (
    <View style={[styles.screen, padded && styles.padded]} testID={testID}>
      {children}
    </View>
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
    backgroundColor: colors.bg,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  padded: {
    paddingHorizontal: spacing.gutter,
  },
  sheet: {
    backgroundColor: colors.surface1,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderTopWidth: 1,
    borderColor: colors.separator,
    paddingHorizontal: spacing.gutter,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
});

export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.sheet, style]}>{children}</View>;
}

export const sheetRadius = radii.sheet;
