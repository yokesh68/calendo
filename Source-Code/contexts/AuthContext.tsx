import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import {
  createGuestSession,
  getCloudSyncAvailability,
  registerWithEmail,
  resolveUserRole,
  restoreAuthSession,
  sendPasswordReset,
  signInWithEmail,
  signOutAccount,
} from '../services/auth/authService';
import type { AdminActor } from '../types/admin';
import {
  createDefaultGuestProfile,
  loadLocalProfile,
  saveLocalProfile,
  switchProfileToGuest,
} from '../services/storage/profileStorage';
import { getSupabaseClient } from '../services/supabase/client';
import type { AuthActionResult, AuthSessionState, UserProfile } from '../types/auth';

export interface AuthContextValue {
  isHydrated: boolean;
  session: AuthSessionState;
  profile: UserProfile;
  isGuest: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  adminActor: AdminActor;
  cloudSyncConfigured: boolean;
  cloudSyncNotice: string | null;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  register: (params: { displayName: string; email: string; password: string }) => Promise<AuthActionResult>;
  forgotPassword: (email: string) => Promise<AuthActionResult>;
  logout: () => Promise<AuthActionResult>;
  continueAsGuest: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<UserProfile>;
  setSyncEnabled: (enabled: boolean) => Promise<AuthActionResult>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  children: React.ReactNode;
  initialSession?: AuthSessionState;
  initialProfile?: UserProfile;
}

export function AuthProvider({ children, initialSession, initialProfile }: AuthProviderProps) {
  const [isHydrated, setIsHydrated] = useState(Boolean(initialSession && initialProfile));
  const [session, setSession] = useState<AuthSessionState>(initialSession ?? createGuestSession());
  const [profile, setProfile] = useState<UserProfile>(initialProfile ?? createDefaultGuestProfile());

  const syncInfo = useMemo(() => getCloudSyncAvailability(), []);

  useEffect(() => {
    if (initialSession && initialProfile) {
      return;
    }
    let mounted = true;
    void (async () => {
      const [restoredSession, localProfile] = await Promise.all([
        restoreAuthSession(),
        loadLocalProfile(),
      ]);
      if (!mounted) return;
      setSession(restoredSession);
      if (restoredSession.mode === 'authenticated') {
        const merged = await saveLocalProfile({
          ...localProfile,
          id: restoredSession.userId,
          email: restoredSession.email,
          isGuest: false,
        });
        if (mounted) setProfile(merged);
      } else {
        setProfile(localProfile);
      }
      setIsHydrated(true);
    })();

    const client = getSupabaseClient();
    const subscription = client?.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      if (nextSession?.user) {
        setSession({
          mode: 'authenticated',
          role: resolveUserRole(nextSession.user),
          userId: nextSession.user.id,
          email: nextSession.user.email ?? null,
          expiresAt: nextSession.expires_at ?? null,
          lastSyncedAt: null,
        });
      } else {
        setSession(createGuestSession());
      }
    });

    return () => {
      mounted = false;
      subscription?.data.subscription.unsubscribe();
    };
  }, [initialSession, initialProfile]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const res = await signInWithEmail(email, password);
      if (res.ok && res.session) {
        setSession(res.session);
        const updated = await saveLocalProfile({
          ...profile,
          id: res.session.userId,
          email: res.session.email,
          isGuest: false,
        });
        setProfile(updated);
      }
      return res;
    },
    [profile],
  );

  const register = useCallback(
    async (params: { displayName: string; email: string; password: string }): Promise<AuthActionResult> => {
      const res = await registerWithEmail(params);
      if (res.ok && res.session) {
        setSession(res.session);
        const updated = await saveLocalProfile({
          ...profile,
          id: res.session.userId,
          displayName: params.displayName.trim(),
          email: res.session.email,
          isGuest: false,
        });
        setProfile(updated);
      }
      return res;
    },
    [profile],
  );

  const forgotPassword = useCallback(async (email: string): Promise<AuthActionResult> => {
    return sendPasswordReset(email);
  }, []);

  const logout = useCallback(async (): Promise<AuthActionResult> => {
    const res = await signOutAccount();
    if (!res.ok) {
      return res;
    }
    setSession(createGuestSession());
    const guestProfile = await switchProfileToGuest(profile);
    setProfile(guestProfile);
    return res;
  }, [profile]);

  const continueAsGuest = useCallback(async () => {
    setSession(createGuestSession());
    const guestProfile = await switchProfileToGuest(profile);
    setProfile(guestProfile);
  }, [profile]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>): Promise<UserProfile> => {
      const saved = await saveLocalProfile({ ...profile, ...patch });
      setProfile(saved);
      return saved;
    },
    [profile],
  );

  const setSyncEnabled = useCallback(
    async (enabled: boolean): Promise<AuthActionResult> => {
      if (enabled && session.mode !== 'authenticated') {
        return {
          ok: false,
          error: 'Sign in with an optional account to enable cloud synchronization. Holiday browsing remains free in Guest Mode.',
        };
      }
      const saved = await saveLocalProfile({ ...profile, syncEnabled: enabled });
      setProfile(saved);
      return {
        ok: true,
        message: enabled
          ? 'Optional account synchronization enabled.'
          : 'Cloud synchronization turned off. All data stays local.',
      };
    },
    [profile, session.mode],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isHydrated,
      session,
      profile,
      isGuest: session.mode === 'guest',
      isAuthenticated: session.mode === 'authenticated',
      isAdmin: session.mode === 'authenticated' && session.role === 'admin',
      adminActor: {
        userId: session.userId,
        email: session.email,
        role: session.role,
      },
      cloudSyncConfigured: syncInfo.configured,
      cloudSyncNotice: syncInfo.reason,
      signIn,
      register,
      forgotPassword,
      logout,
      continueAsGuest,
      updateProfile,
      setSyncEnabled,
    }),
    [
      isHydrated,
      session,
      profile,
      syncInfo,
      signIn,
      register,
      forgotPassword,
      logout,
      continueAsGuest,
      updateProfile,
      setSyncEnabled,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
