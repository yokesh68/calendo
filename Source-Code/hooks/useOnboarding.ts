import { useContext } from 'react';

import { OnboardingContext, type OnboardingContextValue } from '../contexts/OnboardingContext';

export function useOnboarding(): OnboardingContextValue {
  const ctx = useContext(OnboardingContext);
  if (!ctx) {
    return {
      isHydrated: true,
      hasCompletedOnboarding: false,
      completedAt: null,
      completeOnboarding: async () => undefined,
      resetOnboarding: async () => undefined,
    };
  }
  return ctx;
}
