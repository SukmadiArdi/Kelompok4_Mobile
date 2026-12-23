import { useMemo } from 'react';
import { useColorScheme } from '@/components/useColorScheme';
import { useApp } from '@/src/context/AppContext';
import { Colors, getThemeColors, isDarkTheme } from '@/src/constants/Theme';

export type ThemePalette = typeof Colors;

/**
 * Shared theme hook that returns the active color palette (`Colors` or `DarkColors`)
 * and `darkMode` boolean based on user preference (`light` | `dark` | `system`).
 */
export function useAppTheme(): { colors: ThemePalette; darkMode: boolean } {
  const systemScheme = useColorScheme();
  const { userPreferences } = useApp();

  const darkMode = isDarkTheme(userPreferences.theme, systemScheme);
  const colors = useMemo(
    () => getThemeColors(userPreferences.theme, systemScheme),
    [userPreferences.theme, systemScheme]
  );

  return { colors, darkMode };
}
