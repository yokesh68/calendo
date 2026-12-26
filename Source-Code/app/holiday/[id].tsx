import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HolidayDetailView } from '../../features/holidays/HolidayDetailView';
import { useTheme } from '../../hooks/useTheme';

export default function HolidayDetailRoute() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HolidayDetailView
        holidayId={typeof id === 'string' ? id : ''}
        onBack={() => router.back()}
        onViewInCalendar={(isoDate) =>
          router.push({ pathname: '/(tabs)/calendar', params: { date: isoDate } })
        }
      />
    </SafeAreaView>
  );
}
