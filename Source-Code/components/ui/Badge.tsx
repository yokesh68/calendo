import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText, type TextColorToken } from './AppText';

export type BadgeTone = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'neutral';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  dotColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** Compact semantic pill badge for holiday categories, sync status, and counts. */
export function Badge({ label, tone = 'primary', dotColor, style }: BadgeProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;

  const toneMap: Record<BadgeTone, { bg: string; textColor: TextColorToken }> = {
    primary: { bg: colors.primarySoft, textColor: 'primary' },
    secondary: { bg: colors.secondarySoft, textColor: 'primary' },
    success: { bg: colors.successSoft, textColor: 'success' },
    warning: { bg: colors.warningSoft, textColor: 'warning' },
    error: { bg: colors.errorSoft, textColor: 'error' },
    neutral: { bg: colors.surfaceMuted, textColor: 'textSecondary' },
  };

  const palette = toneMap[tone];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xxs + 1,
          gap: spacing.xs,
        },
        style,
      ]}
    >
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      <AppText variant="label" color={palette.textColor} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
});
