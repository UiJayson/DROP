// Type-only. Metro cannot load a .d.ts, and a normal import turns the wildcard into an invalid augmentation.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./images.d.ts" />
import { vanta } from '@drop/ui-tokens';
import { Image, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import kekeSource from '../assets/keke/keke.webp';
const kekeAspect = 279 / 260;

/** Cut-out Bajaj RE photograph. See docs/reference/CREDITS.md. */
export function KekeArt({ width = 220, glow = false }: { width?: number; glow?: boolean }) {
  // `glow` is accepted for older call sites. The headlight glow was decoration and is gone.
  void glow;
  const height = Math.round(width * kekeAspect);
  return (
    <View style={{ width, height }}>
      <Image
        source={kekeSource}
        style={{ width, height }}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

export function KekeGlyph({ size = 16, color = vanta.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 16.5h4.2l1.2-3.2h7.2l1.6 3.2H20" stroke={color} strokeWidth="1.6" fill="none" />
      <Path d="M9 9.5h6.2l1.4 3.6H10.2L9 9.5z" fill={color} />
      <Path d="M8.2 9.5h2.2l-.6 3.6H7.4L8.2 9.5z" fill={color} opacity="0.55" />
      <Circle cx="7.2" cy="17.6" r="1.7" fill={color} />
      <Circle cx="15.4" cy="17.6" r="1.7" fill={color} />
      <Circle cx="19.4" cy="16.6" r="1.35" fill={color} />
    </Svg>
  );
}

export function YellowStar({
  size = 12,
  filled = true,
  outline = vanta.muted,
}: {
  size?: number;
  filled?: boolean;
  outline?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2.6l2.7 6.3 6.8.6-5.2 4.4 1.6 6.6L12 16.8 6.1 20.5l1.6-6.6L2.5 9.5l6.8-.6L12 2.6z"
        fill={filled ? vanta.yellow : 'none'}
        stroke={filled ? vanta.yellow : outline}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
