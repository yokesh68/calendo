import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InteractiveCalendar } from '../../features/calendar/InteractiveCalendar';
import { useTheme } from '../../hooks/useTheme';

export default function CalendarTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { date: paramDate } = useLocalSearchParams<{ date?: string }>();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <InteractiveCalendar
        initialDateIso={typeof paramDate === 'string' ? paramDate : undefined}
        onOpenHoliday={(holidayId) =>
          router.push({ pathname: '/holiday/[id]', params: { id: holidayId } })
        }
      />
    </SafeAreaView>
  );
}
