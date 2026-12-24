import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export type CardVariant = 'elevated' | 'outlined' | 'filled' | 'accent';

export interface CardProps extends Omit<PressableProps, 'style'> {
  variant?: CardVariant;
  accentColor?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Reusable surface container supporting elevated, outlined, filled,
 * and left-accented holiday/event cards in both light and dark themes.
 */
export function Card({
  variant = 'elevated',
  accentColor,
  padding = 'md',
  style,
  onPress,
  children,
  ...rest
}: CardProps) {
  const { theme, isDark } = useTheme();
  const { colors, radius, spacing, shadows } = theme;

  const padMap = {
    none: 0,
    sm: spacing.md,
    md: spacing.cardPadding,
    lg: spacing.xl,
  } as const;

  const variantStyle: ViewStyle = (() => {
    switch (variant) {
      case 'outlined':
        return {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        };
      case 'filled':
        return {
          backgroundColor: colors.surfaceMuted,
          borderWidth: 1,
          borderColor: 'transparent',
        };
      case 'accent':
        return {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderLeftWidth: 4,
          borderLeftColor: accentColor ?? colors.primary,
          ...(isDark ? {} : shadows.sm),
        };
      case 'elevated':
      default:
        return {
          backgroundColor: colors.surfaceElevated,
          borderWidth: 1,
          borderColor: isDark ? colors.border : colors.border,
          ...shadows.sm,
        };
    }
  })();

  const containerStyle: StyleProp<ViewStyle> = [
    styles.base,
    {
      borderRadius: radius.lg,
      padding: padMap[padding],
    },
    variantStyle,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [containerStyle, pressed && styles.pressed]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={containerStyle} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.992 }],
  },
});
