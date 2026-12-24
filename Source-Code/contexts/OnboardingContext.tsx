import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import {
  getOnboardingState,
  resetOnboardingState,
  setOnboardingCompleted,
} from '../services/storage/onboardingStorage';

export interface OnboardingContextValue {
  isHydrated: boolean;
  hasCompletedOnboarding: boolean;
  completedAt: string | null;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

export const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export interface OnboardingProviderProps {
  children: React.ReactNode;
  initialCompleted?: boolean;
}

export function OnboardingProvider({ children, initialCompleted }: OnboardingProviderProps) {
  const [isHydrated, setIsHydrated] = useState(initialCompleted !== undefined);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(Boolean(initialCompleted));
  const [completedAt, setCompletedAt] = useState<string | null>(null);

  useEffect(() => {
    if (initialCompleted !== undefined) {
      return;
    }
    let mounted = true;
    void (async () => {
      const state = await getOnboardingState();
      if (!mounted) return;
      setHasCompletedOnboarding(state.completed);
      setCompletedAt(state.completedAt);
      setIsHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, [initialCompleted]);

  const completeOnboarding = useCallback(async () => {
    const saved = await setOnboardingCompleted(true);
    setHasCompletedOnboarding(saved.completed);
    setCompletedAt(saved.completedAt);
  }, []);

  const resetOnboarding = useCallback(async () => {
    await resetOnboardingState();
    setHasCompletedOnboarding(false);
    setCompletedAt(null);
  }, []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      isHydrated,
      hasCompletedOnboarding,
      completedAt,
      completeOnboarding,
      resetOnboarding,
    }),
    [isHydrated, hasCompletedOnboarding, completedAt, completeOnboarding, resetOnboarding],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}
