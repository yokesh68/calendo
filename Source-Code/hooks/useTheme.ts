import { useContext } from 'react';

import { LIGHT_THEME } from '../constants/theme';
import { ThemeContext, type ThemeContextValue } from '../contexts/ThemeContext';

/**
 * Returns active Calendo theme tokens and theme-mode controls.
 * Falls back safely to LIGHT_THEME if rendered in isolation inside unit tests.
 */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: LIGHT_THEME,
      mode: 'light',
      resolvedMode: 'light',
      isDark: false,
      setMode: () => undefined,
      toggleTheme: () => undefined,
    };
  }
  return ctx;
}
