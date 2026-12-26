import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HolidaysDirectory } from '../../features/holidays/HolidaysDirectory';
import { useTheme } from '../../hooks/useTheme';

export default function HolidaysTabScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <HolidaysDirectory />
    </SafeAreaView>
  );
}
