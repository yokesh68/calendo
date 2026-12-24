import React, { createContext, useCallback, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { getTheme } from '../constants/theme';
import type { CalendoTheme, ResolvedThemeMode, ThemeMode } from '../types/theme';

export interface ThemeContextValue {
  theme: CalendoTheme;
  mode: ThemeMode;
  resolvedMode: ResolvedThemeMode;
  isDark: boolean;
  setMode: (nextMode: ThemeMode) => void;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children: React.ReactNode;
  initialMode?: ThemeMode;
}

export function ThemeProvider({ children, initialMode = 'system' }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(initialMode);

  const resolvedMode: ResolvedThemeMode = useMemo(() => {
    if (mode === 'system') {
      return systemScheme === 'dark' ? 'dark' : 'light';
    }
    return mode;
  }, [mode, systemScheme]);

  const theme = useMemo(() => getTheme(resolvedMode), [resolvedMode]);

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const current = prev === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : prev;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, [systemScheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      mode,
      resolvedMode,
      isDark: resolvedMode === 'dark',
      setMode,
      toggleTheme,
    }),
    [theme, mode, resolvedMode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
