import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type ScrollViewInstance,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { v2Color, v2Font, v2Radius, v2Shadow, v2Size, v2Space, v2Type } from './tokens';

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function prefersReducedTransparency(): boolean {
  return (
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-transparency: reduce)').matches
  );
}

function supportsBackdropFilter(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    return false;
  }
  return (
    CSS.supports('backdrop-filter', 'blur(18px)') ||
    CSS.supports('-webkit-backdrop-filter', 'blur(18px)')
  );
}

function useWebNavGlass(): boolean {
  const [glass, setGlass] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web') {
      return undefined;
    }
    const sync = () => setGlass(supportsBackdropFilter() && !prefersReducedTransparency());
    sync();
    if (typeof matchMedia !== 'function') {
      return undefined;
    }
    const media = matchMedia('(prefers-reduced-transparency: reduce)');
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return glass;
}

const WEB_NAV_GLASS_CSS = `
[data-testid="v2-tab-cluster"][data-glass="on"] {
  background: rgba(255,255,255,.72) !important;
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  border: 1px solid rgba(33,37,41,.12) !important;
  box-shadow: 0 4px 16px rgba(33,37,41,.10);
}
[data-testid="v2-tab-cluster"][data-glass="off"],
[data-testid="v2-tab-cluster"] {
  background: #ffffff;
}
@media (prefers-reduced-transparency: reduce) {
  [data-testid="v2-tab-cluster"] {
    background: #ffffff !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
}
@supports not ((-webkit-backdrop-filter: blur(1px)) or (backdrop-filter: blur(1px))) {
  [data-testid="v2-tab-cluster"] {
    background: #ffffff !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
}
`;

function ensureWebNavGlassCss() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return;
  }
  if (document.getElementById('drop-nav-glass')) {
    return;
  }
  const style = document.createElement('style');
  style.id = 'drop-nav-glass';
  style.textContent = WEB_NAV_GLASS_CSS;
  document.head.appendChild(style);
}

/** Desktop web shell: sheets fill the side panel instead of overlaying the map. */
export const V2PanelContext = createContext(false);

const kekeArt = require('../../../../packages/ui/assets/keke/keke.webp');

export function fontStyle(
  role: keyof typeof v2Type,
  weight: 'regular' | 'medium' | 'semibold' | 'bold' = 'regular',
  color: string = v2Color.text,
): TextStyle {
  const scale = v2Type[role];
  return {
    fontFamily: v2Font[weight],
    fontWeight: 'normal',
    fontSize: scale.fontSize,
    lineHeight: scale.lineHeight,
    letterSpacing: scale.letterSpacing,
    color,
  };
}

export function PrimaryButton({
  label,
  onPress,
  testID,
  orb = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  testID: string;
  orb?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading, busy: loading }}
      testID={testID}
      disabled={loading}
      onPress={onPress}
      style={(state) => [
        styles.primary,
        'hovered' in state && state.hovered && !state.pressed && !loading && !prefersReducedMotion()
          ? styles.hoverLift
          : null,
        state.pressed && styles.pressed,
        loading && styles.primaryLoading,
      ]}
    >
      {loading ? <Spinner /> : null}
      <Text style={[styles.primaryText, orb && styles.primaryOrbLabel]}>{label}</Text>
      {orb && !loading ? (
        <View style={styles.orb}>
          <Chevron color={v2Color.onInk} />
        </View>
      ) : null}
    </Pressable>
  );
}

// Fading-tick ring (Geist spinner pattern), drawn with SVG so it needs no
// platform spinner styling.
function Spinner() {
  const ticks = Array.from({ length: 12 }, (_, index) => index);
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={[styles.spinner, { transform: [{ rotate }] }]} testID="v2-spinner">
      <Svg width={18} height={18} viewBox="0 0 18 18">
        {ticks.map((index) => {
          const angle = (index * 30 * Math.PI) / 180;
          const x1 = 9 + 5.5 * Math.cos(angle);
          const y1 = 9 + 5.5 * Math.sin(angle);
          const x2 = 9 + 8 * Math.cos(angle);
          const y2 = 9 + 8 * Math.sin(angle);
          return (
            <Path
              key={index}
              d={`M${x1.toFixed(2)} ${y1.toFixed(2)} L${x2.toFixed(2)} ${y2.toFixed(2)}`}
              stroke={v2Color.onInk}
              strokeWidth={1.6}
              strokeLinecap="round"
              opacity={0.25 + (index / 12) * 0.75}
            />
          );
        })}
      </Svg>
    </Animated.View>
  );
}

export function CircleButton({
  label,
  testID,
  onPress,
  children,
  floating = true,
  size,
}: {
  label: string;
  testID: string;
  onPress: () => void;
  children: ReactNode;
  floating?: boolean;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      style={({ pressed }) => [
        styles.circle,
        size ? { width: size, height: size, borderRadius: size / 2 } : null,
        floating && v2Shadow.float,
        pressed && styles.pressedSoft,
      ]}
    >
      {children}
    </Pressable>
  );
}

// Snap points as fractions of the sheet's natural height (Wensity Drawer /
// shadcn Drawer pattern): peek keeps the footer CTA visible while the map
// stays tappable above; full is the resting state. Peek is 0.59, not 0.45:
// measured on the home sheet, 0.45 left only a 23px sliver of the
// Ride/Schedule cards above the tab bar (0.50 still clipped them by 37px);
// 0.59 clears the cards with a 14px gap and keeps the map dominant.
const SHEET_SNAPS = [0.59, 1] as const;

export function Sheet({
  children,
  onLayout,
  testID,
  footer,
}: {
  children: ReactNode;
  onLayout?: (height: number) => void;
  testID: string;
  footer?: ReactNode;
}) {
  const panel = useContext(V2PanelContext);
  const natural = useRef(0);
  const [heightAnim] = useState(() => new Animated.Value(0));
  const [snapped, setSnapped] = useState<number | null>(null);
  const dragStart = useRef(0);
  const snappedRef = useRef<number | null>(null);

  useEffect(() => {
    snappedRef.current = snapped;
  }, [snapped]);

  const springTo = useCallback(
    (fraction: number) => {
      if (!natural.current) return;
      setSnapped(fraction);
      Animated.spring(heightAnim, {
        toValue: natural.current * fraction,
        useNativeDriver: false,
        friction: 9,
        tension: 70,
      }).start();
    },
    [heightAnim],
  );

  const [pan, setPan] = useState<ReturnType<typeof PanResponder.create> | null>(null);

  useEffect(() => {
    setPan(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: (_event, gesture) => Math.abs(gesture.dy) > 4,
        onMoveShouldSetPanResponderCapture: (_event, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          dragStart.current = natural.current * (snappedRef.current ?? 1);
        },
        onPanResponderMove: (_event, gesture) => {
          if (!natural.current) return;
          const next = Math.max(
            natural.current * SHEET_SNAPS[0],
            Math.min(natural.current, dragStart.current - gesture.dy),
          );
          heightAnim.setValue(next);
        },
        onPanResponderRelease: (_event, gesture) => {
          if (!natural.current) return;
          const current = dragStart.current - gesture.dy;
          const fraction = current / natural.current;
          // Velocity dismiss/expand: a firm flick wins over position.
          if (gesture.vy > 0.6) return springTo(SHEET_SNAPS[0]);
          if (gesture.vy < -0.6) return springTo(1);
          const nearest = SHEET_SNAPS.reduce((best, snap) =>
            Math.abs(snap - fraction) < Math.abs(best - fraction) ? snap : best,
          );
          springTo(nearest);
        },
      }),
    );
  }, [springTo, heightAnim]);

  if (panel) {
    return (
      <View
        pointerEvents="auto"
        testID={testID}
        onLayout={(event) => onLayout?.(event.nativeEvent.layout.height)}
        style={styles.sheetPanel}
      >
        <ScrollView
          style={styles.sheetScroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.sheetBody}
        >
          {children}
        </ScrollView>
        {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
      </View>
    );
  }

  return (
    <Animated.View
      pointerEvents="auto"
      testID={testID}
      onLayout={(event) => {
        const height = event.nativeEvent.layout.height;
        if (snapped === null) {
          natural.current = height;
          heightAnim.setValue(height);
        }
        onLayout?.(height);
      }}
      style={[styles.sheet, snapped !== null && { height: heightAnim }]}
    >
      <View style={styles.handleZone} {...(pan?.panHandlers ?? {})}>
        <View style={styles.handle} />
      </View>
      <ScrollView
        style={styles.sheetScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.sheetBody}
      >
        {children}
      </ScrollView>
      {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
    </Animated.View>
  );
}

export function TabBar({
  tab,
  onTab,
  bottom,
}: {
  tab: 'home' | 'trips' | 'account';
  onTab: (tab: 'home' | 'trips' | 'account') => void;
  bottom: number;
}) {
  const items = [
    { id: 'home' as const, label: 'Home', icon: 'home' as const },
    { id: 'trips' as const, label: 'Activity', icon: 'clock' as const },
    { id: 'account' as const, label: 'Account', icon: 'person' as const },
  ];
  const glass = useWebNavGlass();
  useEffect(() => {
    ensureWebNavGlassCss();
  }, []);
  return (
    <View style={[styles.tabs, { paddingBottom: Math.max(bottom, 10) }]} testID="v2-tabbar">
      <View
        testID="v2-tab-cluster"
        // @ts-expect-error web data attribute for the glass stylesheet
        dataSet={Platform.OS === 'web' ? { glass: glass ? 'on' : 'off' } : undefined}
        style={[styles.tabCluster, glass ? styles.tabClusterGlass : null]}
      >
        {items.map((item) => {
          const on = tab === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: on }}
              testID={`v2-tab-${item.id}`}
              onPress={() => onTab(item.id)}
              style={styles.tab}
            >
              {item.icon === 'home' ? <HomeIcon on={on} /> : null}
              {item.icon === 'clock' ? <ClockIcon on={on} /> : null}
              {item.icon === 'person' ? <PersonIcon on={on} /> : null}
              <Text
                style={[styles.tabLabel, glass && styles.tabLabelGlass, on && styles.tabLabelOn]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function NoticeBanner({
  message,
  top,
  onDismiss,
}: {
  message: string;
  top: number;
  onDismiss: () => void;
}) {
  return (
    <View
      style={[styles.notice, { top }]}
      testID="v2-notice"
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Text style={styles.noticeText}>{message}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={onDismiss}>
        <Text style={styles.noticeDismiss}>OK</Text>
      </Pressable>
    </View>
  );
}

export function ModalSheet({
  title,
  body,
  action,
  onClose,
}: {
  title: string;
  body: string;
  action?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <View style={styles.modalWrap} testID="v2-modal">
      <Pressable style={styles.modalDim} onPress={onClose} accessibilityLabel="Close sheet" />
      <View style={styles.modalCard}>
        <View style={styles.handle} />
        <Text style={fontStyle('title', 'semibold')}>{title}</Text>
        <Text style={[fontStyle('body', 'regular', v2Color.textSecondary), styles.modalBody]}>
          {body}
        </Text>
        <PrimaryButton label={action ?? 'Close'} onPress={onClose} testID="v2-sheet-close" />
      </View>
    </View>
  );
}

export function Wheel({
  items,
  value,
  onChange,
  testID,
  band = true,
}: {
  items: readonly string[];
  value: string;
  onChange: (value: string) => void;
  testID: string;
  band?: boolean;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  const index = Math.max(0, items.indexOf(value));
  // Live index follows the drag so the perspective type tracks the finger;
  // the committed value settles on momentum end (Wheel Picker pattern).
  const [liveIndex, setLiveIndex] = useState(index);
  const dragging = useRef(false);

  useEffect(() => {
    if (!dragging.current) setLiveIndex(index);
    ref.current?.scrollTo({ y: index * v2Size.wheel, animated: false });
  }, [index]);

  const settle = (offsetY: number) => {
    const next = Math.round(offsetY / v2Size.wheel);
    const clamped = Math.max(0, Math.min(items.length - 1, next));
    setLiveIndex(clamped);
    const item = items[clamped];
    if (item && item !== value) onChange(item);
  };

  return (
    <View style={styles.wheel}>
      {band ? <View pointerEvents="none" style={styles.wheelBar} /> : null}
      <ScrollView
        ref={ref}
        testID={testID}
        showsVerticalScrollIndicator={false}
        snapToInterval={v2Size.wheel}
        decelerationRate="fast"
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingVertical: v2Size.wheel * 2 }}
        onScrollBeginDrag={() => {
          dragging.current = true;
        }}
        onScroll={(event) => {
          const next = Math.round(event.nativeEvent.contentOffset.y / v2Size.wheel);
          setLiveIndex(Math.max(0, Math.min(items.length - 1, next)));
        }}
        onScrollEndDrag={(event) => {
          dragging.current = false;
          settle(event.nativeEvent.contentOffset.y);
        }}
        onMomentumScrollEnd={(event) => {
          dragging.current = false;
          settle(event.nativeEvent.contentOffset.y);
        }}
      >
        {items.map((item, itemIndex) => {
          const distance = Math.abs(itemIndex - liveIndex);
          const textStyle =
            distance === 0
              ? styles.wheelOn
              : distance === 1
                ? styles.wheelNear
                : distance === 2
                  ? styles.wheelMid
                  : styles.wheelFar;
          return (
            <Pressable
              key={item}
              testID={`${testID}-${item}`}
              onPress={() => onChange(item)}
              style={styles.wheelItem}
            >
              <Text numberOfLines={1} style={textStyle}>
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function KekePhoto({ style }: { style?: StyleProp<ImageStyle> }) {
  return (
    <Image accessibilityIgnoresInvertColors source={kekeArt} style={style} resizeMode="contain" />
  );
}

export function Chevron({ color = v2Color.ink }: { color?: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path
        d="M7 4.5 L12 9 L7 13.5"
        stroke={color}
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BackIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path
        d="M11 4.5 L6 9 L11 13.5"
        stroke={v2Color.ink}
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SearchIcon({ color = v2Color.textSecondary }: { color?: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Circle cx={8} cy={8} r={4.5} stroke={color} strokeWidth={1.6} fill="none" />
      <Path d="M11.5 11.5 L15 15" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function LocateIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <Circle cx={10} cy={10} r={3} stroke={v2Color.ink} strokeWidth={1.6} fill="none" />
      <Path
        d="M10 2.5 V5.2 M10 14.8 V17.5 M2.5 10 H5.2 M14.8 10 H17.5"
        stroke={v2Color.ink}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function PlusIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M8 3 V13 M3 8 H13" stroke={v2Color.ink} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function MinusIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path d="M3 8 H13" stroke={v2Color.ink} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

function HomeIcon({ on }: { on: boolean }) {
  const color = on ? v2Color.ink : v2Color.textSecondary;
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Path
        d="M4 10.5 L11 4.5 L18 10.5 V18 H14.2 V13.2 H7.8 V18 H4 Z"
        fill={on ? color : 'none'}
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ClockIcon({ on }: { on: boolean }) {
  const color = on ? v2Color.ink : v2Color.textSecondary;
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={1.6} fill={on ? color : 'none'} />
      <Path
        d="M11 7.5 V11.2 L13.6 12.8"
        stroke={on ? v2Color.onInk : color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PersonIcon({ on }: { on: boolean }) {
  const color = on ? v2Color.ink : v2Color.textSecondary;
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Circle cx={11} cy={8} r={3} stroke={color} strokeWidth={1.6} fill={on ? color : 'none'} />
      <Path
        d="M5.5 17.5 C6.4 14.6 8.4 13.2 11 13.2 C13.6 13.2 15.6 14.6 16.5 17.5"
        stroke={color}
        strokeWidth={1.6}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function StarIcon({ on }: { on: boolean }) {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28">
      <Path
        d="M14 4.2 L16.7 10.4 L23.4 11.1 L18.4 15.6 L19.8 22.2 L14 18.8 L8.2 22.2 L9.6 15.6 L4.6 11.1 L11.3 10.4 Z"
        fill={on ? v2Color.ink : 'none'}
        stroke={on ? v2Color.ink : v2Color.textSecondary}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CashIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22">
      <Rect
        x={3}
        y={5.5}
        width={16}
        height={11}
        rx={2}
        stroke={v2Color.success}
        strokeWidth={1.5}
        fill="none"
      />
      <Circle cx={11} cy={11} r={2.2} stroke={v2Color.success} strokeWidth={1.4} fill="none" />
    </Svg>
  );
}

/** Top-down keke for the map. White body, one front wheel, two rear wheels. */
export function kekeMarkerSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
    <circle cx="14" cy="5.5" r="3" fill="#2A2A2A"/>
    <rect x="5.5" y="8" width="17" height="18" rx="5" fill="#F7F4EE" stroke="#222" stroke-width="1.4"/>
    <path d="M8 16 H20" stroke="#D9D3C8" stroke-width="1"/>
    <circle cx="8.2" cy="29.5" r="3" fill="#2A2A2A"/>
    <circle cx="19.8" cy="29.5" r="3" fill="#2A2A2A"/>
  </svg>`;
}

const styles = StyleSheet.create({
  primary: {
    height: v2Size.button,
    borderRadius: v2Radius.pill,
    backgroundColor: v2Color.ink,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: v2Space.lg,
  },
  primaryText: {
    ...fontStyle('button', 'semibold', v2Color.onInk),
    flex: 1,
    textAlign: 'center',
  },
  primaryOrbLabel: { textAlign: 'left', marginLeft: 4 },
  primaryLoading: { opacity: 0.75 },
  spinner: { marginRight: 10 },
  orb: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: v2Color.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  pressed: { opacity: 0.86 },
  pressedSoft: { opacity: 0.8 },
  hoverLift: { transform: [{ translateY: -2 }] },
  circle: {
    width: v2Size.circle,
    height: v2Size.circle,
    borderRadius: v2Size.circle / 2,
    backgroundColor: v2Color.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    backgroundColor: v2Color.bg,
    borderTopLeftRadius: v2Radius.xl,
    borderTopRightRadius: v2Radius.xl,
    maxHeight: '78%',
    minHeight: 0,
    flexDirection: 'column',
    overflow: 'hidden',
    ...v2Shadow.sheet,
  },
  sheetPanel: {
    flex: 1,
    backgroundColor: v2Color.bg,
    minHeight: 0,
    flexDirection: 'column',
    overflow: 'hidden',
  },
  sheetScroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  handleZone: {
    paddingTop: 8,
    paddingBottom: 6,
    alignItems: 'center',
    userSelect: 'none',
    // @ts-expect-error web-only: keep the browser from hijacking the drag
    touchAction: 'none',
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: v2Color.lineStrong,
  },
  sheetBody: {
    paddingHorizontal: v2Space.lg,
    paddingBottom: v2Space.md,
    flexGrow: 1,
  },
  sheetFooter: {
    flexShrink: 0,
    paddingTop: v2Space.xs,
    backgroundColor: v2Color.bg,
  },
  tabs: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  tabCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 28,
    minWidth: 248,
    backgroundColor: v2Color.bg,
    borderWidth: 1,
    borderColor: v2Color.line,
    overflow: 'hidden',
    ...v2Shadow.float,
  },
  tabClusterGlass: {
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderColor: 'rgba(33,37,41,0.12)',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
  },
  tab: {
    width: 76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 48,
    paddingVertical: 4,
  },
  tabLabel: { ...fontStyle('caption', 'medium', v2Color.textSecondary) },
  tabLabelGlass: { color: '#3D444B' },
  tabLabelOn: { color: v2Color.ink },
  notice: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
    backgroundColor: v2Color.ink,
    borderRadius: v2Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  noticeText: { ...fontStyle('label', 'medium', v2Color.onInk), flex: 1 },
  noticeDismiss: { ...fontStyle('label', 'semibold', v2Color.onInk) },
  modalWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    zIndex: 30,
  },
  modalDim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17,17,17,0.28)',
  },
  modalCard: {
    backgroundColor: v2Color.bg,
    borderTopLeftRadius: v2Radius.xl,
    borderTopRightRadius: v2Radius.xl,
    paddingHorizontal: v2Space.lg,
    paddingBottom: v2Space.xl,
    gap: 8,
  },
  modalBody: { marginBottom: 8 },
  wheel: { height: v2Size.wheel * 5, overflow: 'hidden', flex: 1 },
  wheelBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: v2Size.wheel * 2 - 3,
    height: 36,
    backgroundColor: '#F2F2F2',
    borderRadius: 8,
  },
  wheelItem: { height: v2Size.wheel, alignItems: 'center', justifyContent: 'center' },
  wheelOn: { ...fontStyle('title', 'semibold', v2Color.ink), fontSize: 20, lineHeight: 24 },
  wheelNear: { ...fontStyle('headline', 'regular', '#8A8A8A'), fontSize: 17, lineHeight: 21 },
  wheelMid: { ...fontStyle('label', 'regular', '#8A8A8A'), fontSize: 14, lineHeight: 18 },
  wheelFar: { ...fontStyle('caption', 'regular', '#8A8A8A'), fontSize: 11, lineHeight: 14 },
});
