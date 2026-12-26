import { useContext } from 'react';

import { AuthContext, type AuthContextValue } from '../contexts/AuthContext';
import { createGuestSession } from '../services/auth/authService';
import { createDefaultGuestProfile } from '../services/storage/profileStorage';

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      isHydrated: true,
      session: createGuestSession(),
      profile: createDefaultGuestProfile(),
      isGuest: true,
      isAuthenticated: false,
      isAdmin: false,
      adminActor: { userId: 'guest', email: null, role: 'guest' },
      cloudSyncConfigured: false,
      cloudSyncNotice: null,
      signIn: async () => ({ ok: false, error: 'AuthProvider not mounted' }),
      register: async () => ({ ok: false, error: 'AuthProvider not mounted' }),
      forgotPassword: async () => ({ ok: false, error: 'AuthProvider not mounted' }),
      logout: async () => ({ ok: true }),
      continueAsGuest: async () => undefined,
      updateProfile: async (patch) => ({ ...createDefaultGuestProfile(), ...patch }),
      setSyncEnabled: async () => ({ ok: false, error: 'AuthProvider not mounted' }),
    };
  }
  return ctx;
}
