import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createGuestSession,
  getCloudSyncAvailability,
  signInWithEmail,
  signOutAccount,
} from '../../services/auth/authService';
import {
  createDefaultGuestProfile,
  GUEST_USER_ID,
  loadLocalProfile,
  saveLocalProfile,
  switchProfileToGuest,
} from '../../services/storage/profileStorage';
import { validateDisplayName, validateEmail, validatePassword } from '../../utils/validators';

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

jest.mock('expo-secure-store', () => ({
  isAvailableAsync: jest.fn(async () => false),
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

describe('Auth Validators, Profile Storage & Guest Auth Service', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('validates email, password, and display name rules', () => {
    expect(validateEmail('')).toBeTruthy();
    expect(validateEmail('invalid-email')).toBeTruthy();
    expect(validateEmail('planner@calendo.in')).toBeNull();

    expect(validatePassword('123')).toBeTruthy();
    expect(validatePassword('secret123')).toBeNull();

    expect(validateDisplayName('A')).toBeTruthy();
    expect(validateDisplayName('Karthik')).toBeNull();
  });

  test('persists local profile and switches cleanly back to guest mode', async () => {
    const initial = await loadLocalProfile();
    expect(initial.isGuest).toBe(true);
    expect(initial.id).toBe(GUEST_USER_ID);
    expect(initial.stateCode).toBe('TN');

    const updated = await saveLocalProfile({
      ...initial,
      id: 'user-123',
      email: 'karthik@example.com',
      displayName: 'Karthik',
      district: 'Madurai',
      weekendPolicy: 'second_fourth_sat_sun',
      syncEnabled: true,
      isGuest: false,
    });
    expect(updated.district).toBe('Madurai');
    expect(updated.syncEnabled).toBe(true);

    const guestAgain = await switchProfileToGuest(updated);
    expect(guestAgain.id).toBe(GUEST_USER_ID);
    expect(guestAgain.isGuest).toBe(true);
    expect(guestAgain.email).toBeNull();
    expect(guestAgain.syncEnabled).toBe(false);
    expect(guestAgain.district).toBe('Madurai');
  });

  test('reports unconfigured Supabase honestly without blocking guest mode', async () => {
    const guest = createGuestSession();
    expect(guest.mode).toBe('guest');
    expect(createDefaultGuestProfile().syncEnabled).toBe(false);

    const syncInfo = getCloudSyncAvailability();
    expect(syncInfo.configured).toBe(false);

    const signInResult = await signInWithEmail('user@example.com', 'password123');
    expect(signInResult.ok).toBe(false);
    expect(signInResult.error).toContain('EXPO_PUBLIC_SUPABASE_URL');

    const signOutResult = await signOutAccount();
    expect(signOutResult.ok).toBe(true);
  });
});
