/** Display and body families. Native faces are the names registered by expo-google-fonts. */
export const fontFamily = {
  display: 'Syne',
  body: 'Plus Jakarta Sans',
  displayExtraBold: 'Syne_800ExtraBold',
  displayBold: 'Syne_700Bold',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemibold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
} as const;

export const fontCssVariables = {
  '--font-display': "'Syne', sans-serif",
  '--font-body': "'Plus Jakarta Sans', sans-serif",
} as const;

export type FontWeightName = '400' | '500' | '600' | '700' | '800';

/**
 * Toile-style display heading metrics.
 * Weight 800, tracking about -0.045em, line height 1.08.
 */
export function displayMetrics(fontSize: number): {
  fontSize: number;
  lineHeight: number;
  fontWeight: '800';
  letterSpacing: number;
} {
  return {
    fontSize,
    lineHeight: Math.round(fontSize * 1.08),
    fontWeight: '800',
    letterSpacing: Math.round(fontSize * -0.45) / 10,
  };
}

export const typeScale = {
  largeTitle: displayMetrics(34),
  title: displayMetrics(28),
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' as const },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' as const },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  fare: { fontSize: 36, lineHeight: 44, fontWeight: '700' as const },
} as const;

export type TypeStyle = keyof typeof typeScale;
