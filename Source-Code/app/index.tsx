import React from 'react';
import { Redirect } from 'expo-router';

import { CalendoSplash } from '../components/splash/CalendoSplash';
import { useAuth } from '../hooks/useAuth';
import { useOnboarding } from '../hooks/useOnboarding';

export default function IndexGate() {
  const { isHydrated: onboardingReady, hasCompletedOnboarding } = useOnboarding();
  const { isHydrated: authReady } = useAuth();

  if (!onboardingReady || !authReady) {
    return <CalendoSplash />;
  }

  if (hasCompletedOnboarding) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/welcome" />;
}
