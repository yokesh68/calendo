import React from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HomeDashboard } from '../../features/dashboard/HomeDashboard';
import { useTheme } from '../../hooks/useTheme';

export default function HomeTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HomeDashboard
        onNavigateTab={(route) => router.push(route)}
        onOpenHoliday={(id) => router.push({ pathname: '/holiday/[id]', params: { id } })}
      />
    </SafeAreaView>
  );
}
