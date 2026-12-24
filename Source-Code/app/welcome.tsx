import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WelcomeScreen } from '../features/onboarding/WelcomeScreen';
import { useOnboarding } from '../hooks/useOnboarding';
import { useTheme } from '../hooks/useTheme';

export default function WelcomeRoute() {
  const router = useRouter();
  const { theme } = useTheme();
  const { completeOnboarding } = useOnboarding();
  const [submitting, setSubmitting] = useState(false);

  const handleSkip = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await completeOnboarding();
      router.replace('/(tabs)');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <WelcomeScreen
        isSubmitting={submitting}
        onContinue={() => router.push('/onboarding')}
        onSkip={() => void handleSkip()}
      />
    </SafeAreaView>
  );
}
