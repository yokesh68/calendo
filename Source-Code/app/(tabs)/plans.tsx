import React from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Badge, Button, Card, HeaderBar } from '../../components';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

const POLICY_LABELS: Record<string, string> = {
  sat_sun: 'All Saturdays & Sundays Off',
  second_fourth_sat_sun: '2nd & 4th Saturdays + Sundays Off',
  sun_only: 'Sundays Only Off',
};

export default function PlansTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile, isAuthenticated } = useAuth();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HeaderBar
        title="My Plans"
        subtitle="Leave Budget, Events & Tasks"
        rightSlot={
          <Badge
            label={profile.syncEnabled && isAuthenticated ? 'Cloud Sync On' : 'Local Only'}
            tone={profile.syncEnabled && isAuthenticated ? 'success' : 'neutral'}
          />
        }
      />

      <ScrollView
        contentContainerStyle={{ padding: theme.spacing.screenPadding, gap: theme.spacing.md }}
        showsVerticalScrollIndicator={false}
      >
        <Card variant="elevated" style={{ gap: theme.spacing.sm }}>
          <AppText variant="h3">Annual Leave Allowances</AppText>
          <AppText variant="caption" color="textSecondary">
            Weekend Policy: {POLICY_LABELS[profile.weekendPolicy] ?? profile.weekendPolicy}
          </AppText>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Badge label={`CL: ${profile.annualClQuota}`} tone="primary" />
            <Badge label={`EL: ${profile.annualElQuota}`} tone="success" />
            <Badge label={`RL: ${profile.annualRlQuota}`} tone="warning" />
          </View>
          <Button
            title="Edit Quotas in Profile"
            variant="outline"
            size="sm"
            onPress={() => router.push('/(tabs)/profile')}
          />
        </Card>

        <Card variant="outlined" style={{ gap: theme.spacing.xs }}>
          <AppText variant="bodyStrong">Personal Events, Tasks & Long Weekends</AppText>
          <AppText variant="body" color="textSecondary">
            Your personal plans work offline in Guest Mode and can optionally sync to your Supabase
            account whenever you choose to sign in.
          </AppText>
          {!isAuthenticated ? (
            <Button
              title="Enable Optional Cloud Sync"
              variant="secondary"
              size="sm"
              onPress={() => router.push('/auth/login')}
            />
          ) : null}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
