import { fontFamily, typeScale, type FontWeightName, type TypeStyle } from '@drop/ui-tokens';
import { Platform, type TextStyle } from 'react-native';

const nativeBody: Record<FontWeightName, string> = {
  '400': fontFamily.bodyRegular,
  '500': fontFamily.bodyMedium,
  '600': fontFamily.bodySemibold,
  '700': fontFamily.bodyBold,
  '800': fontFamily.bodyBold,
};

/** Body face. Weight is selected from the loaded Plus Jakarta Sans files on native. */
export function bodyText(weight: FontWeightName = '400'): TextStyle {
  if (Platform.OS === 'web') {
    return {
      fontFamily: "var(--font-body, 'Plus Jakarta Sans', sans-serif)",
      fontWeight: weight,
    };
  }
  return {
    fontFamily: nativeBody[weight],
    fontWeight: 'normal',
  };
}

function displayFace(): TextStyle {
  if (Platform.OS === 'web') {
    return {
      fontFamily: "var(--font-display, 'Syne', sans-serif)",
      fontWeight: '800',
    };
  }
  return {
    fontFamily: fontFamily.displayExtraBold,
    fontWeight: 'normal',
  };
}

/**
 * Hero and section headings: Syne Extra Bold, tracking about -0.045em, line height 1.08.
 * Pass the size the screen already uses.
 */
export function displayText(fontSize: number): TextStyle {
  return {
    fontSize,
    lineHeight: Math.round(fontSize * 1.08),
    letterSpacing: Math.round(fontSize * -0.45) / 10,
    ...displayFace(),
  };
}

export function typeStyle(name: TypeStyle): TextStyle {
  const token = typeScale[name];
  const display = name === 'largeTitle' || name === 'title';
  return {
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    ...('letterSpacing' in token ? { letterSpacing: token.letterSpacing } : null),
    ...(display ? displayFace() : bodyText(token.fontWeight)),
  };
}
