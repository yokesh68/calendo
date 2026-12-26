import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Badge, Button, CalendoLogo, Card, HeaderBar } from '../../components';
import { BRAND } from '../../constants/brand';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export default function HomeTabScreen() {
  const router = useRouter();
  const { theme, isDark, toggleTheme } = useTheme();
  const { profile, isGuest } = useAuth();
  const { colors, spacing } = theme;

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
          <View style={styles.row}>
            <CalendoLogo size={52} />
            <View style={{ flex: 1, gap: spacing.xxs }}>
              <AppText variant="h3">Hello, {profile.displayName}</AppText>
              <Badge
                label={isGuest ? 'Guest Mode · Offline Ready' : 'Signed In · Sync Ready'}
                tone={isGuest ? 'secondary' : 'success'}
                dotColor={isGuest ? colors.primary : colors.success}
              />
            </View>
          </View>
          <AppText variant="body" color="textSecondary">
            Browse India & Tamil Nadu government holidays anytime without signing in. Sign in from
            Profile only if you want optional cloud backup across devices.
          </AppText>
          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <Button
              title="Browse Holidays"
              variant="primary"
              size="sm"
              onPress={() => router.push('/(tabs)/holidays')}
            />
            <Button
              title={isGuest ? 'Optional Sync' : 'View Profile'}
              variant="outline"
              size="sm"
              onPress={() => router.push('/(tabs)/profile')}
            />
          </View>
        </Card>

        <View style={{ gap: spacing.sm }}>
          <AppText variant="h3">Quick Navigation</AppText>
          <Card variant="outlined" onPress={() => router.push('/(tabs)/calendar')} style={{ gap: spacing.xs }}>
            <AppText variant="bodyStrong">Interactive Calendar</AppText>
            <AppText variant="caption" color="textSecondary">
              View Month, Week, Agenda, and Tamil solar date overlays for {profile.stateCode}.
            </AppText>
          </Card>
          <Card variant="outlined" onPress={() => router.push('/(tabs)/plans')} style={{ gap: spacing.xs }}>
            <AppText variant="bodyStrong">My Plans & Leave Budget</AppText>
            <AppText variant="caption" color="textSecondary">
              CL: {profile.annualClQuota} · EL: {profile.annualElQuota} · RL: {profile.annualRlQuota} days configured
            </AppText>
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
