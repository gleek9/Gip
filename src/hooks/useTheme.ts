import { useColorScheme } from 'react-native';

import { useUiStore } from '@/store';
import { darkTheme, lightTheme, type Theme } from '@/theme';

export function useTheme(): Theme {
  const themeMode = useUiStore((s) => s.themeMode);
  const systemScheme = useColorScheme();
  const effectiveScheme = themeMode === 'system' ? systemScheme : themeMode;
  return effectiveScheme === 'dark' ? darkTheme : lightTheme;
}
