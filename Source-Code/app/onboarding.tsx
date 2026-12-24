import React from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OnboardingFlow } from '../features/onboarding/OnboardingFlow';
import { useOnboarding } from '../hooks/useOnboarding';
import { useTheme } from '../hooks/useTheme';

export default function OnboardingRoute() {
  const router = useRouter();
  const { theme } = useTheme();
  const { completeOnboarding } = useOnboarding();

  const finishAndEnterApp = async () => {
    await completeOnboarding();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <OnboardingFlow
        onComplete={finishAndEnterApp}
        onSkip={finishAndEnterApp}
        onBackToWelcome={() => router.back()}
      />
    </SafeAreaView>
  );
}
