export type ThemeMode = 'light' | 'dark' | 'system';

export type ResolvedThemeMode = 'light' | 'dark';

export interface ColorTokens {
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  secondary: string;
  secondarySoft: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textOnPrimary: string;
  border: string;
  borderStrong: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  tabBarBackground: string;
  tabBarBorder: string;
  weekendTint: string;
  gazetted: string;
  publicHoliday: string;
  restrictedHoliday: string;
  bankHoliday: string;
  festival: string;
  personalEvent: string;
}

export interface TypographyStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: '400' | '500' | '600' | '700' | '800';
  letterSpacing: number;
}

export interface TypographyScale {
  display: TypographyStyle;
  h1: TypographyStyle;
  h2: TypographyStyle;
  h3: TypographyStyle;
  subtitle: TypographyStyle;
  body: TypographyStyle;
  bodyStrong: TypographyStyle;
  caption: TypographyStyle;
  label: TypographyStyle;
  overline: TypographyStyle;
  calendarNumber: TypographyStyle;
}

export interface SpacingScale {
  none: number;
  xxs: number;
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  xxxl: number;
  section: number;
  screenPadding: number;
  cardPadding: number;
  minTouchTarget: number;
  tabBarHeight: number;
}

export interface RadiusScale {
  none: number;
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
  pill: number;
}

export interface ShadowToken {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation: number;
}

export interface ShadowScale {
  none: ShadowToken;
  sm: ShadowToken;
  md: ShadowToken;
  lg: ShadowToken;
}

export interface CalendoTheme {
  mode: ResolvedThemeMode;
  colors: ColorTokens;
  typography: TypographyScale;
  spacing: SpacingScale;
  radius: RadiusScale;
  shadows: ShadowScale;
}
