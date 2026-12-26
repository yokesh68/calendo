import React from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SmartHolidayPlanner } from '../../features/planner/SmartHolidayPlanner';
import { useTheme } from '../../hooks/useTheme';

export default function PlansTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <SmartHolidayPlanner
        onOpenMainCalendar={(dateIso) =>
          router.push({ pathname: '/(tabs)/calendar', params: { date: dateIso } })
        }
      />
    </SafeAreaView>
  );
}
