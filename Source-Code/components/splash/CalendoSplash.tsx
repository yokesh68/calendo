import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';

import { BRAND } from '../../constants/brand';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../ui/AppText';
import { CalendoLogo } from '../ui/CalendoLogo';

export interface CalendoSplashProps {
  statusLabel?: string;
}

/**
 * Branded CALENDO splash screen shown while hydrating local preferences
 * and onboarding state.
 */
export function CalendoSplash({ statusLabel = 'Preparing your calendar...' }: CalendoSplashProps) {
  const { theme } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  return (
    <View
      testID="calendo-splash-screen"
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <Animated.View
        style={[
          styles.centerBlock,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
            gap: theme.spacing.lg,
          },
        ]}
      >
        <CalendoLogo size={96} />
        <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
          <AppText variant="display" color="text" style={styles.brandWordmark}>
            {BRAND.name}
          </AppText>
          <AppText variant="subtitle" color="textSecondary" align="center">
            {BRAND.taglineEn}
          </AppText>
        </View>
      </Animated.View>

      <View style={[styles.footer, { gap: theme.spacing.sm }]}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
        <AppText variant="caption" color="textMuted">
          {statusLabel}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 64,
    paddingHorizontal: 24,
  },
  centerBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWordmark: {
    letterSpacing: 3,
  },
  footer: {
    alignItems: 'center',
  },
});
