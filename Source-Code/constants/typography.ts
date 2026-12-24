import type { TypographyScale } from '../types/theme';

/**
 * Typography scale designed for clean hierarchy and generous line-height
 * to prevent vertical clipping on Tamil script glyphs.
 */
export const TYPOGRAPHY: TypographyScale = {
  display: {
    fontSize: 30,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  h1: {
    fontSize: 24,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  h3: {
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '600',
    letterSpacing: 0,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
    letterSpacing: 0,
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
  bodyStrong: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  caption: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    letterSpacing: 0.2,
  },
  label: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  overline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  calendarNumber: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    letterSpacing: 0,
  },
};
