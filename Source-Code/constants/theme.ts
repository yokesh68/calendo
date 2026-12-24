import { DARK_COLORS, LIGHT_COLORS } from './colors';
import { RADIUS } from './radius';
import { SPACING } from './spacing';
import { TYPOGRAPHY } from './typography';
import type { CalendoTheme, ResolvedThemeMode, ShadowScale } from '../types/theme';

const LIGHT_SHADOWS: ShadowScale = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#172554',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#172554',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#172554',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
  },
};

const DARK_SHADOWS: ShadowScale = {
  none: LIGHT_SHADOWS.none,
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.24,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 6,
  },
};

export const LIGHT_THEME: CalendoTheme = {
  mode: 'light',
  colors: LIGHT_COLORS,
  typography: TYPOGRAPHY,
  spacing: SPACING,
  radius: RADIUS,
  shadows: LIGHT_SHADOWS,
};

export const DARK_THEME: CalendoTheme = {
  mode: 'dark',
  colors: DARK_COLORS,
  typography: TYPOGRAPHY,
  spacing: SPACING,
  radius: RADIUS,
  shadows: DARK_SHADOWS,
};

export function getTheme(mode: ResolvedThemeMode): CalendoTheme {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}
