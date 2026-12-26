import type { UserRole } from '../../types/admin';
import type { AuthActionResult, AuthSessionState } from '../../types/auth';
import { getSupabaseClient, isSupabaseConfigured } from '../supabase/client';
import { GUEST_USER_ID } from '../storage/profileStorage';

const CONFIG_MISSING_MSG =
  'Cloud account sync is not configured yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env, or continue in Guest Mode.';

export function resolveUserRole(user: {
  app_metadata?: Record<string, unknown>;
} | null | undefined): UserRole {
  if (!user) return 'guest';
  return user.app_metadata?.role === 'admin' ? 'admin' : 'user';
}

export function createGuestSession(): AuthSessionState {
  return {
    mode: 'guest',
    role: 'guest',
    userId: GUEST_USER_ID,
    email: null,
    expiresAt: null,
    lastSyncedAt: null,
  };
}

export async function restoreAuthSession(): Promise<AuthSessionState> {
  const client = getSupabaseClient();
  if (!client) {
    return createGuestSession();
  }
  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.user) {
      return createGuestSession();
    }
    return {
      mode: 'authenticated',
      role: resolveUserRole(data.session.user),
      userId: data.session.user.id,
      email: data.session.user.email ?? null,
      expiresAt: data.session.expires_at ?? null,
      lastSyncedAt: null,
    };
  } catch {
    return createGuestSession();
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthActionResult & { session?: AuthSessionState }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: CONFIG_MISSING_MSG };
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message ?? 'Unable to sign in.' };
  }

  return {
    ok: true,
    message: 'Signed in successfully. Optional cloud sync is ready.',
    session: {
      mode: 'authenticated',
      role: resolveUserRole(data.user),
      userId: data.user.id,
      email: data.user.email ?? email.trim(),
      expiresAt: data.session?.expires_at ?? null,
      lastSyncedAt: null,
    },
  };
}

export async function registerWithEmail(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<AuthActionResult & { session?: AuthSessionState }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: CONFIG_MISSING_MSG };
  }

  const { data, error } = await client.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: { display_name: params.displayName.trim() },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data.session && data.user) {
    return {
      ok: true,
      requiresEmailConfirmation: true,
      message: 'Account created! Check your inbox to confirm your email before signing in.',
    };
  }

  return {
    ok: true,
    message: 'Account created and signed in.',
    session: data.user
      ? {
          mode: 'authenticated',
          role: resolveUserRole(data.user),
          userId: data.user.id,
          email: data.user.email ?? params.email.trim(),
          expiresAt: data.session?.expires_at ?? null,
          lastSyncedAt: null,
        }
      : undefined,
  };
}

export async function sendPasswordReset(email: string): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: CONFIG_MISSING_MSG };
  }

  const { error } = await client.auth.resetPasswordForEmail(email.trim());
  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    message: 'If an account matches that email, a password reset link has been sent.',
  };
}

export async function signOutAccount(): Promise<AuthActionResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: true, message: 'Returned to Guest Mode.' };
  }

  const { error } = await client.auth.signOut();
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, message: 'Signed out. Continuing in Guest Mode.' };
}

export function getCloudSyncAvailability(): { configured: boolean; reason: string | null } {
  if (isSupabaseConfigured()) {
    return { configured: true, reason: null };
  }
  return { configured: false, reason: CONFIG_MISSING_MSG };
}
