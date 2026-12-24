import { BRAND, DARK_COLORS, DARK_THEME, getTheme, LIGHT_COLORS, LIGHT_THEME, RADIUS, SPACING, TYPOGRAPHY } from '../../constants';

describe('Calendo Design System Tokens', () => {
  test('preserves exact brand identity palette', () => {
    expect(BRAND.name).toBe('CALENDO');
    expect(BRAND.taglineEn).toBe('Plan Your Holidays, Organize Your Days.');
    expect(LIGHT_COLORS.primary).toBe('#2563EB');
    expect(LIGHT_COLORS.secondary).toBe('#60A5FA');
    expect(LIGHT_COLORS.background).toBe('#F8FAFC');
    expect(LIGHT_COLORS.text).toBe('#172554');
    expect(LIGHT_COLORS.success).toBe('#16A34A');
    expect(LIGHT_COLORS.warning).toBe('#F59E0B');
  });

  test('resolves light and dark themes cleanly', () => {
    expect(getTheme('light')).toBe(LIGHT_THEME);
    expect(getTheme('dark')).toBe(DARK_THEME);
    expect(DARK_COLORS.background).not.toBe(LIGHT_COLORS.background);
    expect(DARK_COLORS.text).not.toBe(LIGHT_COLORS.text);
  });

  test('enforces generous Tamil-safe line-heights and 4pt spacing grid', () => {
    Object.values(TYPOGRAPHY).forEach((style) => {
      expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize + 4);
    });
    expect(SPACING.minTouchTarget).toBeGreaterThanOrEqual(44);
    expect(RADIUS.pill).toBeGreaterThan(RADIUS.xxl);
  });
});
