import { useEffect, useRef } from 'react';
import { BackHandler, Platform } from 'react-native';

type HistoryState = { dropDepth?: number };

function webHistory(): History | null {
  if (Platform.OS !== 'web') {
    return null;
  }
  const scope = globalThis as { history?: History; addEventListener?: typeof addEventListener };
  if (!scope.history?.pushState || !scope.addEventListener) {
    return null;
  }
  return scope.history;
}

/**
 * Keeps browser / Android back in sync with an in-app depth counter.
 * Call the same `onBack` from Header back buttons (via `popAppBack` when depth > 0
 * on web, or directly otherwise).
 */
export function useStackBack(depth: number, onBack: () => void) {
  const depthRef = useRef(depth);
  const onBackRef = useRef(onBack);
  const ignorePop = useRef(false);
  onBackRef.current = onBack;

  useEffect(() => {
    const history = webHistory();
    if (!history) {
      depthRef.current = depth;
      return;
    }
    if (depth > depthRef.current) {
      ignorePop.current = true;
      history.pushState({ dropDepth: depth } satisfies HistoryState, '');
      ignorePop.current = false;
    } else if (depth < depthRef.current && history.state && 'dropDepth' in history.state) {
      // In-app back already applied; keep the browser stack aligned without
      // firing another pop when we programmatically step back.
      ignorePop.current = true;
      history.replaceState({ dropDepth: depth } satisfies HistoryState, '');
      ignorePop.current = false;
    }
    depthRef.current = depth;
  }, [depth]);

  useEffect(() => {
    const history = webHistory();
    const scope = globalThis as {
      addEventListener?: typeof addEventListener;
      removeEventListener?: typeof removeEventListener;
    };
    if (!history || !scope.addEventListener || !scope.removeEventListener) {
      return undefined;
    }
    const onPopState = () => {
      if (ignorePop.current) {
        return;
      }
      if (depthRef.current > 0) {
        onBackRef.current();
      }
    };
    scope.addEventListener('popstate', onPopState);
    return () => scope.removeEventListener?.('popstate', onPopState);
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (depthRef.current <= 0) {
        return false;
      }
      onBackRef.current();
      return true;
    });
    return () => sub.remove();
  }, []);
}

/** Prefer history.back() on web so popstate and the reducer stay aligned. */
export function popAppBack(depth: number, fallback: () => void) {
  const history = webHistory();
  if (history && depth > 0 && history.state && 'dropDepth' in (history.state as HistoryState)) {
    history.back();
    return;
  }
  fallback();
}
