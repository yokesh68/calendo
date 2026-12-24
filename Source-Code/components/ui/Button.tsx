import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText, type TextColorToken } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style'> {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Primary action button adhering to Calendo spacing, 44dp minimum touch target,
 * loading indicator state, and WCAG-friendly contrast tokens.
 */
export function Button({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing } = theme;
  const isDisabled = disabled || loading;

  const sizeConfig = {
    sm: { minHeight: 38, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, textVariant: 'label' as const },
    md: { minHeight: spacing.minTouchTarget, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, textVariant: 'bodyStrong' as const },
    lg: { minHeight: 52, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, textVariant: 'subtitle' as const },
  }[size];

  const palette: { bg: string; bgPressed: string; border: string; textColor: TextColorToken } = (() => {
    switch (variant) {
      case 'secondary':
        return { bg: colors.secondarySoft, bgPressed: colors.secondary, border: 'transparent', textColor: 'primary' };
      case 'outline':
        return { bg: 'transparent', bgPressed: colors.primarySoft, border: colors.borderStrong, textColor: 'text' };
      case 'ghost':
        return { bg: 'transparent', bgPressed: colors.surfaceMuted, border: 'transparent', textColor: 'primary' };
      case 'success':
        return { bg: colors.success, bgPressed: colors.success, border: 'transparent', textColor: 'textOnPrimary' };
      case 'danger':
        return { bg: colors.error, bgPressed: colors.error, border: 'transparent', textColor: 'textOnPrimary' };
      case 'primary':
      default:
        return { bg: colors.primary, bgPressed: colors.primaryPressed, border: 'transparent', textColor: 'textOnPrimary' };
    }
  })();

  return (
    <Pressable
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: sizeConfig.minHeight,
          paddingHorizontal: sizeConfig.paddingHorizontal,
          paddingVertical: sizeConfig.paddingVertical,
          borderRadius: radius.md,
          backgroundColor: pressed && !isDisabled ? palette.bgPressed : palette.bg,
          borderColor: palette.border,
          borderWidth: palette.border === 'transparent' ? 0 : 1,
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={colors[palette.textColor]}
          testID="button-loading-indicator"
        />
      ) : (
        <View style={[styles.content, { gap: spacing.xs }]}>
          {leftIcon}
          <AppText variant={sizeConfig.textVariant} color={palette.textColor} numberOfLines={1}>
            {title}
          </AppText>
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
