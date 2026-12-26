import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PersonalEventsManager } from '../../features/events/PersonalEventsManager';
import { useTheme } from '../../hooks/useTheme';

export default function PlansTabScreen() {
  const { theme } = useTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <PersonalEventsManager />
    </SafeAreaView>
  );
}
