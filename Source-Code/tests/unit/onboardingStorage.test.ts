import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  getOnboardingState,
  isOnboardingCompleted,
  ONBOARDING_STORAGE_KEY,
  resetOnboardingState,
  setOnboardingCompleted,
} from '../../services/storage/onboardingStorage';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStore.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockStore.delete(key);
    }),
    clear: jest.fn(async () => {
      mockStore.clear();
    }),
  },
}));

describe('onboardingStorage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('returns false by default when no state is saved', async () => {
    const state = await getOnboardingState();
    expect(state).toEqual({ completed: false, completedAt: null });
    expect(await isOnboardingCompleted()).toBe(false);
  });

  test('persists onboarding completion locally and supports reset', async () => {
    const saved = await setOnboardingCompleted(true);
    expect(saved.completed).toBe(true);
    expect(saved.completedAt).toBeTruthy();

    expect(await isOnboardingCompleted()).toBe(true);

    await resetOnboardingState();
    expect(await isOnboardingCompleted()).toBe(false);
  });

  test('falls back safely if stored value is corrupted JSON', async () => {
    await AsyncStorage.setItem(ONBOARDING_STORAGE_KEY, '{not-valid-json');
    const state = await getOnboardingState();
    expect(state).toEqual({ completed: false, completedAt: null });
  });
});
