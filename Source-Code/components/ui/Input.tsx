import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { AppText } from './AppText';

export interface InputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Accessible form input with focus highlight, error state, helper text,
 * and optional clear button.
 */
export function Input({
  label,
  helperText,
  errorText,
  leftAdornment,
  rightAdornment,
  clearable = false,
  onClear,
  value,
  onFocus,
  onBlur,
  containerStyle,
  style,
  editable = true,
  ...rest
}: InputProps) {
  const { theme } = useTheme();
  const { colors, radius, spacing, typography } = theme;
  const [focused, setFocused] = useState(false);

  const hasError = Boolean(errorText);
  const borderColor = hasError
    ? colors.error
    : focused
      ? colors.primary
      : colors.borderStrong;

  const showClear = clearable && Boolean(value && value.length > 0) && editable;

  return (
    <View style={[styles.wrapper, { gap: spacing.xs }, containerStyle]}>
      {label ? (
        <AppText variant="label" color={hasError ? 'error' : 'text'}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          {
            minHeight: spacing.minTouchTarget + 4,
            borderRadius: radius.md,
            borderColor,
            borderWidth: focused || hasError ? 1.5 : 1,
            backgroundColor: editable ? colors.surface : colors.surfaceMuted,
            paddingHorizontal: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        {leftAdornment}
        <TextInput
          value={value}
          editable={editable}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: colors.text,
              fontSize: typography.body.fontSize,
              lineHeight: typography.body.lineHeight,
            },
            style,
          ]}
          {...rest}
        />
        {showClear ? (
          <Pressable
            onPress={onClear}
            accessibilityRole="button"
            accessibilityLabel="Clear input"
            hitSlop={8}
            style={[
              styles.clearBtn,
              { backgroundColor: colors.surfaceMuted, borderRadius: radius.pill },
            ]}
          >
            <AppText variant="caption" color="textSecondary">
              ✕
            </AppText>
          </Pressable>
        ) : null}
        {rightAdornment}
      </View>

      {hasError ? (
        <AppText variant="caption" color="error" accessibilityLiveRegion="polite">
          {errorText}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" color="textMuted">
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
  clearBtn: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
