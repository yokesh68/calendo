import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, CalendoLogo, Card, HeaderBar } from '../../components';
import { useTheme } from '../../hooks/useTheme';

export interface AuthFormShellProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  onContinueAsGuest: () => void;
  errorBanner?: string | null;
  infoBanner?: string | null;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Shared layout for optional Login, Register, and Forgot Password screens.
 * Keeps "Continue as Guest" prominent so holiday browsing never requires login.
 */
export function AuthFormShell({
  title,
  subtitle,
  onBack,
  onContinueAsGuest,
  errorBanner,
  infoBanner,
  children,
  footer,
}: AuthFormShellProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <HeaderBar title={title} subtitle="Optional Cloud Sync" showBack onBackPress={onBack} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.lg }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.hero, { gap: spacing.sm }]}>
            <CalendoLogo size={56} />
            <Badge label="Login Optional · Guest Mode Supported" tone="secondary" />
            <AppText variant="h2" align="center">
              {title}
            </AppText>
            <AppText variant="body" color="textSecondary" align="center">
              {subtitle}
            </AppText>
          </View>

          {errorBanner ? (
            <Card variant="outlined" style={{ borderColor: colors.error, backgroundColor: colors.errorSoft }}>
              <AppText variant="body" color="error">
                {errorBanner}
              </AppText>
            </Card>
          ) : null}

          {infoBanner ? (
            <Card variant="outlined" style={{ borderColor: colors.success, backgroundColor: colors.successSoft }}>
              <AppText variant="body" color="success">
                {infoBanner}
              </AppText>
            </Card>
          ) : null}

          <Card variant="elevated" padding="lg" style={{ gap: spacing.md }}>
            {children}
          </Card>

          {footer}

          <Button
            title="Continue as Guest (No Login Required)"
            variant="ghost"
            fullWidth
            onPress={onContinueAsGuest}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  hero: {
    alignItems: 'center',
    paddingTop: 8,
  },
});
