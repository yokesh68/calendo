import React from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HolidaysDirectory } from '../../features/holidays/HolidaysDirectory';
import { useTheme } from '../../hooks/useTheme';

export default function HolidaysTabScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HolidaysDirectory
        onOpenHoliday={(holiday) =>
          router.push({ pathname: '/holiday/[id]', params: { id: holiday.id } })
        }
      />
    </SafeAreaView>
  );
}
