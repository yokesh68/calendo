import React from 'react';
import { Redirect } from 'expo-router';

import { CalendoSplash } from '../components/splash/CalendoSplash';
import { useOnboarding } from '../hooks/useOnboarding';

export default function IndexGate() {
  const { isHydrated, hasCompletedOnboarding } = useOnboarding();

  if (!isHydrated) {
    return <CalendoSplash />;
  }

  if (hasCompletedOnboarding) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/welcome" />;
}
