import { TextStyle, ViewStyle } from 'react-native';

/**
 * SwiftHaul visual language — bright "Bolt-style" green, bold black type,
 * soft grey surfaces and generous rounded geometry.
 */
export const colors = {
  green: '#34D186',
  greenPressed: '#2CBE78',
  greenDark: '#1FA968',
  greenSoft: '#E8F9F1',

  ink: '#141416',
  black: '#0B0B0C',
  gray900: '#242428',
  gray800: '#333338',
  gray700: '#56565F',
  gray600: '#70707A',
  gray500: '#92929C',
  gray400: '#B9B9C1',
  gray300: '#D8D8DE',
  gray200: '#EBEBEF',
  gray100: '#F5F5F7',

  white: '#FFFFFF',
  bg: '#F7F7F8',

  red: '#E5484D',
  redSoft: '#FDECEC',
  amber: '#DB9A00',
  amberSoft: '#FFF5DC',
  blue: '#3E7BFA',
  blueSoft: '#EBF1FF',
} as const;

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  sheet: 30,
  full: 999,
} as const;

export const shadows: Record<'card' | 'float' | 'sheet', ViewStyle> = {
  card: {
    shadowColor: '#0B0B0C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  float: {
    shadowColor: '#0B0B0C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
  sheet: {
    shadowColor: '#0B0B0C',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.08,
    shadowRadius: 28,
    elevation: 18,
  },
};

export const typography: Record<
  'display' | 'title' | 'h2' | 'h3' | 'body' | 'label' | 'caption' | 'tiny',
  TextStyle
> = {
  display: { fontSize: 34, fontWeight: '800', letterSpacing: -1.2, color: colors.ink },
  title: { fontSize: 26, fontWeight: '800', letterSpacing: -0.8, color: colors.ink },
  h2: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4, color: colors.ink },
  h3: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2, color: colors.ink },
  body: { fontSize: 15, fontWeight: '500', color: colors.gray900 },
  label: { fontSize: 13, fontWeight: '600', color: colors.gray600 },
  caption: { fontSize: 12, fontWeight: '500', color: colors.gray500 },
  tiny: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4, color: colors.gray500 },
};

/** Upper-case field labels like Bolt's destination inputs. */
export const fieldLabel: TextStyle = {
  fontSize: 11,
  fontWeight: '700',
  letterSpacing: 0.8,
  color: colors.gray500,
  textTransform: 'uppercase',
};

export const screenPadding = 20;
