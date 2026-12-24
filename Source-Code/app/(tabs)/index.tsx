import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BRAND } from '../../constants/brand';
import { AppText, Badge, Button, CalendoLogo, Card, HeaderBar } from '../../components';
import { useOnboarding } from '../../hooks/useOnboarding';
import { useTheme } from '../../hooks/useTheme';

export default function HomeScreen() {
  const router = useRouter();
  const { theme, isDark, toggleTheme } = useTheme();
  const { completedAt, resetOnboarding } = useOnboarding();
  const { colors, spacing } = theme;

  const handleReplayOnboarding = async () => {
    await resetOnboarding();
    router.replace('/welcome');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title={BRAND.name}
        subtitle={BRAND.taglineEn}
        rightSlot={
          <Button
            title={isDark ? 'Light' : 'Dark'}
            variant="outline"
            size="sm"
            onPress={toggleTheme}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.lg }}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="accent" accentColor={colors.primary} style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <CalendoLogo size={52} />
            <View style={{ flex: 1, gap: spacing.xxs }}>
              <AppText variant="h3">Welcome to Calendo</AppText>
              <Badge label="Onboarding Saved Locally" tone="success" />
            </View>
          </View>
          <AppText variant="body" color="textSecondary">
            {completedAt
              ? `Setup completed on ${completedAt.slice(0, 10)}. Interactive calendar, Tamil Nadu holiday directory, and offline SQLite modules are scheduled for upcoming phases.`
              : 'Interactive calendar, Tamil Nadu holiday directory, and offline SQLite modules are ready to plug in across upcoming phases.'}
          </AppText>
          <Button
            title="Replay Onboarding"
            variant="secondary"
            size="sm"
            onPress={() => void handleReplayOnboarding()}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
