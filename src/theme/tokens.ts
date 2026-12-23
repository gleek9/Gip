import type { TextStyle, ViewStyle } from 'react-native';

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  primary: string;
  primaryPressed: string;
  primaryText: string;
  primarySoft: string;
  primarySoftText: string;
  priceDown: string;
  priceDownBg: string;
  priceUp: string;
  priceUpBg: string;
  danger: string;
  dangerBg: string;
  overlay: string;
  tabBarBg: string;
  tabBarBorder: string;
}

export const lightColors: ThemeColors = {
  background: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F3EFEA',
  border: '#EAE4DC',
  textPrimary: '#1F1D1A',
  textSecondary: '#5C564E',
  textTertiary: '#726B62',
  primary: '#E85D3F',
  primaryPressed: '#D14B2F',
  primaryText: '#FFFFFF',
  primarySoft: '#FDECE8',
  primarySoftText: '#B83D22',
  priceDown: '#15803D',
  priceDownBg: '#E6F6EC',
  priceUp: '#B91C1C',
  priceUpBg: '#FEECEC',
  danger: '#B91C1C',
  dangerBg: '#FEECEC',
  overlay: 'rgba(31, 29, 26, 0.44)',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#EAE4DC',
};

export const darkColors: ThemeColors = {
  background: '#141210',
  surface: '#1E1B18',
  surfaceElevated: '#27231F',
  surfaceMuted: '#2B2622',
  border: '#3A342E',
  textPrimary: '#FAF8F5',
  textSecondary: '#C9C2B9',
  textTertiary: '#9E968C',
  primary: '#F07154',
  primaryPressed: '#E85D3F',
  primaryText: '#141210',
  primarySoft: 'rgba(232, 93, 63, 0.20)',
  primarySoftText: '#FFB3A1',
  priceDown: '#4ADE80',
  priceDownBg: 'rgba(74, 222, 128, 0.14)',
  priceUp: '#FCA5A5',
  priceUpBg: 'rgba(252, 165, 165, 0.14)',
  danger: '#FCA5A5',
  dangerBg: 'rgba(252, 165, 165, 0.14)',
  overlay: 'rgba(0, 0, 0, 0.68)',
  tabBarBg: '#141210',
  tabBarBorder: '#302B25',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 12,
  md: 16,
  card: 20,
  sheet: 28,
  full: 9999,
} as const;

export interface ThemeTypography {
  title: TextStyle;
  heading: TextStyle;
  subheading: TextStyle;
  body: TextStyle;
  bodyMedium: TextStyle;
  label: TextStyle;
  caption: TextStyle;
  price: TextStyle;
  button: TextStyle;
}

export const typography: ThemeTypography = {
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.7,
  },
  heading: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.35,
  },
  subheading: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
  },
  price: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  button: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
    lineHeight: 20,
  },
};

export interface ThemeShadows {
  sm: ViewStyle;
  md: ViewStyle;
  fab: ViewStyle;
}

export const lightShadows: ThemeShadows = {
  sm: {
    shadowColor: '#1F1D1A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#1F1D1A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  fab: {
    shadowColor: '#E85D3F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.30,
    shadowRadius: 14,
    elevation: 6,
  },
};

export const darkShadows: ThemeShadows = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  fab: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
};

export interface Theme {
  scheme: 'light' | 'dark';
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: ThemeTypography;
  shadows: ThemeShadows;
}

export const lightTheme: Theme = {
  scheme: 'light',
  isDark: false,
  colors: lightColors,
  spacing,
  radii,
  typography,
  shadows: lightShadows,
};

export const darkTheme: Theme = {
  scheme: 'dark',
  isDark: true,
  colors: darkColors,
  spacing,
  radii,
  typography,
  shadows: darkShadows,
};
