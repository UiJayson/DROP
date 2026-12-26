import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';

import { usePreferences } from '../components/glassyui/glass-provider';
import { translate, type AppLanguage, type TranslationKey } from './i18n';

export type AppAppearance = 'system' | 'light' | 'dark' | 'warm';
export type ResolvedAppearance = 'light' | 'dark' | 'warm';

export type ThemePalette = {
  mode: ResolvedAppearance;
  canvas: string;
  bg: string;
  surface: string;
  ink: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  fill: string;
  fillStrong: string;
  line: string;
  onInk: string;
  buttonBg: string;
  buttonText: string;
  tabClusterBg: string;
  tabIndicatorBg: string;
  tabIndicatorBorder: string;
};

export const THEME_PALETTES: Record<ResolvedAppearance, ThemePalette> = {
  light: {
    mode: 'light',
    canvas: '#F5F5F5',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    ink: '#101010',
    text: '#101010',
    textSecondary: '#5C5C5C',
    textTertiary: '#737373',
    fill: '#F4F4F5',
    fillStrong: '#E6E6E6',
    line: '#E6E6E6',
    onInk: '#FFFFFF',
    buttonBg: '#0D0D0D',
    buttonText: '#FFFFFF',
    tabClusterBg: 'rgba(255, 255, 255, 0.88)',
    tabIndicatorBg: 'rgba(16, 16, 16, 0.08)',
    tabIndicatorBorder: 'rgba(16, 16, 16, 0.10)',
  },
  dark: {
    mode: 'dark',
    canvas: '#0A0A0B',
    bg: '#121215',
    surface: '#1A1A1F',
    ink: '#F5F5F7',
    text: '#F5F5F7',
    textSecondary: '#A1A1AA',
    textTertiary: '#8E8E98',
    fill: '#1E1E24',
    fillStrong: '#2C2C34',
    line: 'rgba(255, 255, 255, 0.10)',
    onInk: '#0D0D0D',
    buttonBg: '#F5F5F7',
    buttonText: '#0D0D0D',
    tabClusterBg: 'rgba(22, 22, 27, 0.88)',
    tabIndicatorBg: 'rgba(255, 255, 255, 0.14)',
    tabIndicatorBorder: 'rgba(255, 255, 255, 0.18)',
  },
  warm: {
    mode: 'warm',
    canvas: '#F4EFE6',
    bg: '#FAF7F2',
    surface: '#FBF9F5',
    ink: '#1C1917',
    text: '#1C1917',
    textSecondary: '#6B6560',
    textTertiary: '#857E77',
    fill: '#EFEAE0',
    fillStrong: '#E3DCD0',
    line: '#E4DDD2',
    onInk: '#FAF7F2',
    buttonBg: '#1C1917',
    buttonText: '#FAF7F2',
    tabClusterBg: 'rgba(250, 247, 242, 0.90)',
    tabIndicatorBg: 'rgba(28, 25, 23, 0.08)',
    tabIndicatorBorder: 'rgba(28, 25, 23, 0.10)',
  },
};

const STORAGE_KEY = 'drop.prefs.v1';

type StoredPrefs = {
  appearance: AppAppearance;
  language: AppLanguage;
};

function readStoredPrefs(): StoredPrefs {
  const fallback: StoredPrefs = { appearance: 'light', language: 'en' };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    const appearance: AppAppearance =
      parsed.appearance === 'system' ||
      parsed.appearance === 'dark' ||
      parsed.appearance === 'warm' ||
      parsed.appearance === 'light'
        ? parsed.appearance
        : 'light';
    const language: AppLanguage =
      parsed.language === 'ig' || parsed.language === 'ha' || parsed.language === 'yo'
        ? parsed.language
        : 'en';
    return { appearance, language };
  } catch {
    return fallback;
  }
}

function writeStoredPrefs(next: StoredPrefs): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors in private browsing.
  }
}

function readBrowserDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

type AppPrefsContextValue = {
  appearance: AppAppearance;
  resolvedAppearance: ResolvedAppearance;
  language: AppLanguage;
  palette: ThemePalette;
  setAppearance: (next: AppAppearance) => void;
  setLanguage: (next: AppLanguage) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
};

const defaultContext: AppPrefsContextValue = {
  appearance: 'light',
  resolvedAppearance: 'light',
  language: 'en',
  palette: THEME_PALETTES.light,
  setAppearance: () => undefined,
  setLanguage: () => undefined,
  t: (key, vars) => translate('en', key, vars),
};

const AppPrefsContext = createContext<AppPrefsContextValue>(defaultContext);

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const rnScheme = useColorScheme();
  const [prefs, setPrefs] = useState<StoredPrefs>(() => readStoredPrefs());
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' ? readBrowserDark() : rnScheme === 'dark',
  );
  const glass = usePreferences();

  // Live listener for OS/browser light/dark appearance changes.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      setSystemDark(rnScheme === 'dark');
      return undefined;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(media.matches);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [rnScheme]);

  const resolvedAppearance: ResolvedAppearance =
    prefs.appearance === 'system' ? (systemDark ? 'dark' : 'light') : prefs.appearance;

  useEffect(() => {
    glass.setPreferences({ theme: resolvedAppearance === 'dark' ? 'dark' : 'light' });
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-drop-theme', resolvedAppearance);
      document.documentElement.setAttribute('data-drop-appearance', prefs.appearance);
      document.documentElement.setAttribute('lang', prefs.language);
      document.body.style.backgroundColor = THEME_PALETTES[resolvedAppearance].canvas;
      document.body.style.color = THEME_PALETTES[resolvedAppearance].text;
    }
  }, [glass, prefs.appearance, prefs.language, resolvedAppearance]);

  const setAppearance = useCallback((appearance: AppAppearance) => {
    setPrefs((prev) => {
      const next = { ...prev, appearance };
      writeStoredPrefs(next);
      return next;
    });
  }, []);

  const setLanguage = useCallback((language: AppLanguage) => {
    setPrefs((prev) => {
      const next = { ...prev, language };
      writeStoredPrefs(next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(prefs.language, key, vars),
    [prefs.language],
  );

  const value = useMemo<AppPrefsContextValue>(
    () => ({
      appearance: prefs.appearance,
      resolvedAppearance,
      language: prefs.language,
      palette: THEME_PALETTES[resolvedAppearance],
      setAppearance,
      setLanguage,
      t,
    }),
    [prefs.appearance, prefs.language, resolvedAppearance, setAppearance, setLanguage, t],
  );

  return <AppPrefsContext.Provider value={value}>{children}</AppPrefsContext.Provider>;
}

export function useAppPrefs(): AppPrefsContextValue {
  return useContext(AppPrefsContext);
}
