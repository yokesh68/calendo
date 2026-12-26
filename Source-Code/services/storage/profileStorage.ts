import AsyncStorage from '@react-native-async-storage/async-storage';

import type { UserProfile } from '../../types/auth';

export const USER_PROFILE_STORAGE_KEY = '@calendo/user_profile_v1';
export const GUEST_USER_ID = 'guest';

export function createDefaultGuestProfile(): UserProfile {
  return {
    id: GUEST_USER_ID,
    displayName: 'Guest Planner',
    email: null,
    stateCode: 'TN',
    district: 'Chennai',
    weekendPolicy: 'sat_sun',
    annualClQuota: 12,
    annualElQuota: 15,
    annualRlQuota: 3,
    preferredLanguage: 'en',
    syncEnabled: false,
    isGuest: true,
    updatedAt: new Date().toISOString(),
  };
}

export async function loadLocalProfile(): Promise<UserProfile> {
  try {
    const raw = await AsyncStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (!raw) {
      return createDefaultGuestProfile();
    }
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    const defaults = createDefaultGuestProfile();
    return {
      ...defaults,
      ...parsed,
      id: typeof parsed.id === 'string' && parsed.id ? parsed.id : defaults.id,
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName
          : defaults.displayName,
    };
  } catch {
    return createDefaultGuestProfile();
  }
}

export async function saveLocalProfile(profile: UserProfile): Promise<UserProfile> {
  const next: UserProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export async function switchProfileToGuest(existing?: UserProfile): Promise<UserProfile> {
  const base = existing ?? (await loadLocalProfile());
  return saveLocalProfile({
    ...base,
    id: GUEST_USER_ID,
    email: null,
    isGuest: true,
    syncEnabled: false,
  });
}
