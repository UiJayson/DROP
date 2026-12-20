/**
 * Owner-approved brand direction: black and white, with blue as a restrained
 * third accent. Passenger, Rider, and Admin share these values. Role layouts
 * stay separate.
 */
export const brand = {
  canvas: '#F4F4F5',
  bg: '#FFFFFF',
  ink: '#0A0A0A',
  text: '#111111',
  textSecondary: '#5C5C63',
  textTertiary: '#8A8A90',
  fill: '#F4F4F5',
  fillStrong: '#E8E8EA',
  line: '#E4E4E7',
  accent: '#1D4ED8',
  accentSoft: '#E8F0FE',
  origin: '#0A0A0A',
  route: '#1D4ED8',
  success: '#1E8E4E',
  danger: '#D92D20',
  onInk: '#FFFFFF',
  halo: 'rgba(29, 78, 216, 0.18)',
  shadow: 'rgba(10, 10, 10, 0.10)',
} as const;

export type BrandToken = keyof typeof brand;
