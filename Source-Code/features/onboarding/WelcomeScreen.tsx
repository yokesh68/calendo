import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BRAND } from '../../constants/brand';
import { useTheme } from '../../hooks/useTheme';
import { AppText } from '../../components/ui/AppText';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { CalendoLogo } from '../../components/ui/CalendoLogo';
import { Card } from '../../components/ui/Card';

export interface WelcomeScreenProps {
  onContinue: () => void;
  onSkip: () => void;
  isSubmitting?: boolean;
}

/**
 * Welcome entry screen introducing CALENDO before the 3-step onboarding walkthrough.
 */
export function WelcomeScreen({
  onContinue,
  onSkip,
  isSubmitting = false,
}: WelcomeScreenProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { padding: spacing.xxl, gap: spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Badge label="India · Tamil Nadu" tone="primary" dotColor={colors.primary} />
          <Button
            title="Skip"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onPress={onSkip}
            accessibilityLabel="Skip onboarding"
          />
        </View>

        <View style={[styles.hero, { gap: spacing.lg }]}>
          <CalendoLogo size={96} />
          <View style={{ alignItems: 'center', gap: spacing.xs }}>
            <AppText variant="overline" color="primary">
              WELCOME TO
            </AppText>
            <AppText variant="display" align="center" style={styles.wordmark}>
              {BRAND.name}
            </AppText>
            <AppText variant="h3" color="textSecondary" align="center">
              {BRAND.taglineEn}
            </AppText>
            <AppText variant="caption" color="textMuted" align="center">
              {BRAND.taglineTa}
            </AppText>
          </View>
        </View>

        <Card variant="outlined" padding="lg" style={{ gap: spacing.md }}>
          <AppText variant="h3">Built for Everyday Clarity</AppText>
          <View style={{ gap: spacing.sm }}>
            <View style={[styles.featureRow, { gap: spacing.sm }]}>
              <Badge label="01" tone="primary" />
              <AppText variant="body" color="textSecondary" style={{ flex: 1 }}>
                Verified Central & Tamil Nadu Government Holiday Directory
              </AppText>
            </View>
            <View style={[styles.featureRow, { gap: spacing.sm }]}>
              <Badge label="02" tone="success" />
              <AppText variant="body" color="textSecondary" style={{ flex: 1 }}>
                Personal Events, Tasks, Milestones & Long Weekend Finder
              </AppText>
            </View>
            <View style={[styles.featureRow, { gap: spacing.sm }]}>
              <Badge label="03" tone="warning" />
              <AppText variant="body" color="textSecondary" style={{ flex: 1 }}>
                Offline-First SQLite Storage in English & தமிழ்
              </AppText>
            </View>
          </View>
        </Card>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: spacing.xxl,
            paddingBottom: spacing.xxl,
            paddingTop: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
            gap: spacing.sm,
          },
        ]}
      >
        <Button
          title="Explore Features"
          variant="primary"
          size="lg"
          fullWidth
          loading={isSubmitting}
          onPress={onContinue}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  wordmark: {
    letterSpacing: 2.5,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footer: {
    width: '100%',
  },
});
