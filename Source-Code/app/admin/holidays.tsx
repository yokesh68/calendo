import React from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HolidayAdminConsole } from '../../features/admin/HolidayAdminConsole';
import { useTheme } from '../../hooks/useTheme';

export default function HolidayAdminRoute() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HolidayAdminConsole
        onBack={() => router.back()}
        onOpenLogin={() => router.push('/auth/login')}
      />
    </SafeAreaView>
  );
}
