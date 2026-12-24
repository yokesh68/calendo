import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_STORAGE_KEY = '@calendo/onboarding_completed_v1';

export interface OnboardingState {
  completed: boolean;
  completedAt: string | null;
}

/**
 * Persists and retrieves onboarding completion locally using AsyncStorage.
 * Safely handles malformed or missing keys so cold starts never crash.
 */
export async function getOnboardingState(): Promise<OnboardingState> {
  try {
    const raw = await AsyncStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) {
      return { completed: false, completedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<OnboardingState>;
    return {
      completed: Boolean(parsed.completed),
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
    };
  } catch {
    return { completed: false, completedAt: null };
  }
}

export async function isOnboardingCompleted(): Promise<boolean> {
  const state = await getOnboardingState();
  return state.completed;
}

export async function setOnboardingCompleted(completed = true): Promise<OnboardingState> {
  const next: OnboardingState = {
    completed,
    completedAt: completed ? new Date().toISOString() : null,
  };
  await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function resetOnboardingState(): Promise<void> {
  await AsyncStorage.removeItem(ONBOARDING_STORAGE_KEY);
}
