import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { BRAND } from '../../constants/brand';
import { useTheme } from '../../hooks/useTheme';

export interface CalendoLogoProps {
  size?: number;
  variant?: 'default' | 'inverted';
  style?: StyleProp<ViewStyle>;
}

/**
 * Original geometric CALENDO application logo matching the launcher icon:
 * Cobalt rounded badge housing a minimal calendar sheet with semantic holiday dots.
 */
export function CalendoLogo({ size = 80, variant = 'default', style }: CalendoLogoProps) {
  const { theme } = useTheme();
  const { colors } = theme;

  const isInverted = variant === 'inverted';
  const outerBg = isInverted ? '#FFFFFF' : BRAND.primaryColor;
  const sheetBg = isInverted ? '#EFF6FF' : '#F8FAFC';
  const headerBg = isInverted ? BRAND.primaryColor : BRAND.textColor;
  const cornerRadius = Math.round(size * 0.24);
  const sheetWidth = Math.round(size * 0.6);
  const sheetHeight = Math.round(size * 0.56);
  const dotSize = Math.max(4, Math.round(size * 0.085));
  const ringWidth = Math.max(3, Math.round(size * 0.055));
  const ringHeight = Math.max(6, Math.round(size * 0.11));

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="CALENDO logo"
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: cornerRadius,
          backgroundColor: outerBg,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.ringsRow,
          {
            width: sheetWidth * 0.62,
            marginBottom: -Math.round(ringHeight * 0.45),
          },
        ]}
      >
        <View
          style={{
            width: ringWidth,
            height: ringHeight,
            borderRadius: ringWidth / 2,
            backgroundColor: sheetBg,
            borderWidth: 1,
            borderColor: headerBg,
          }}
        />
        <View
          style={{
            width: ringWidth,
            height: ringHeight,
            borderRadius: ringWidth / 2,
            backgroundColor: sheetBg,
            borderWidth: 1,
            borderColor: headerBg,
          }}
        />
      </View>

      <View
        style={[
          styles.sheet,
          {
            width: sheetWidth,
            height: sheetHeight,
            borderRadius: Math.round(size * 0.11),
            backgroundColor: sheetBg,
          },
        ]}
      >
        <View
          style={{
            height: Math.round(sheetHeight * 0.26),
            backgroundColor: headerBg,
          }}
        />

        <View style={[styles.dotGrid, { padding: Math.round(size * 0.065), gap: Math.round(size * 0.05) }]}>
          <View style={styles.dotRow}>
            <View style={[styles.dot, { width: dotSize, height: dotSize, backgroundColor: colors.borderStrong }]} />
            <View style={[styles.dot, { width: dotSize, height: dotSize, backgroundColor: colors.borderStrong }]} />
            <View style={[styles.dot, { width: dotSize, height: dotSize, backgroundColor: BRAND.successColor }]} />
          </View>
          <View style={styles.dotRow}>
            <View style={[styles.dot, { width: dotSize, height: dotSize, backgroundColor: BRAND.warningColor }]} />
            <View
              style={[
                styles.featuredDot,
                {
                  width: dotSize * 1.15,
                  height: dotSize * 1.15,
                  borderRadius: Math.round(dotSize * 0.35),
                  backgroundColor: BRAND.primaryColor,
                },
              ]}
            />
            <View style={[styles.dot, { width: dotSize, height: dotSize, backgroundColor: colors.borderStrong }]} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#172554',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
  },
  ringsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  sheet: {
    overflow: 'hidden',
  },
  dotGrid: {
    flex: 1,
    justifyContent: 'center',
  },
  dotRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  dot: {
    borderRadius: 999,
  },
  featuredDot: {},
});
