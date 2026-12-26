import type { UserRole } from './admin';

export type AuthMode = 'guest' | 'authenticated';

export type WeekendPolicy = 'sat_sun' | 'second_fourth_sat_sun' | 'sun_only';

export type SupportedLanguage = 'en' | 'ta';

export interface UserProfile {
  id: string;
  displayName: string;
  email: string | null;
  stateCode: string;
  district: string;
  weekendPolicy: WeekendPolicy;
  annualClQuota: number;
  annualElQuota: number;
  annualRlQuota: number;
  preferredLanguage: SupportedLanguage;
  syncEnabled: boolean;
  isGuest: boolean;
  updatedAt: string;
}

export interface AuthSessionState {
  mode: AuthMode;
  role: UserRole;
  userId: string;
  email: string | null;
  expiresAt: number | null;
  lastSyncedAt: string | null;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresEmailConfirmation?: boolean;
}
