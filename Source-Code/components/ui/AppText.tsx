import React from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import type { ColorTokens, TypographyScale } from '../../types/theme';

export type TextVariant = keyof TypographyScale;
export type TextColorToken = keyof Pick<
  ColorTokens,
  'text' | 'textSecondary' | 'textMuted' | 'textOnPrimary' | 'primary' | 'secondary' | 'success' | 'warning' | 'error'
>;

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: TextColorToken;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

/** Brand-consistent typography component supporting English and Tamil line-heights. */
export function AppText({
  variant = 'body',
  color = 'text',
  align,
  style,
  children,
  ...rest
}: AppTextProps) {
  const { theme } = useTheme();
  const typeStyle = theme.typography[variant];

  return (
    <Text
      style={[
        {
          fontSize: typeStyle.fontSize,
          lineHeight: typeStyle.lineHeight,
          fontWeight: typeStyle.fontWeight,
          letterSpacing: typeStyle.letterSpacing,
          color: theme.colors[color],
          textAlign: align,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
