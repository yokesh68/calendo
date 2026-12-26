import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

const memoryFallback = new Map<string, string>();

/**
 * Encrypted SecureStore adapter for Supabase auth tokens on Android/iOS,
 * falling back safely to in-memory storage when SecureStore is unavailable (web/tests).
 */
export const secureAuthStorage: SupportedStorage = {
  getItem: async (key: string) => {
    try {
      const available = await SecureStore.isAvailableAsync();
      if (available) {
        return await SecureStore.getItemAsync(key);
      }
    } catch {
      // Fall back to memory storage if native module is unavailable
    }
    return memoryFallback.get(key) ?? null;
  },
  setItem: async (key: string, value: string) => {
    try {
      const available = await SecureStore.isAvailableAsync();
      if (available) {
        await SecureStore.setItemAsync(key, value);
        return;
      }
    } catch {
      // Fall back to memory storage
    }
    memoryFallback.set(key, value);
  },
  removeItem: async (key: string) => {
    try {
      const available = await SecureStore.isAvailableAsync();
      if (available) {
        await SecureStore.deleteItemAsync(key);
        return;
      }
    } catch {
      // Fall back to memory storage
    }
    memoryFallback.delete(key);
  },
};

export function getSupabaseConfig(): { url: string; anonKey: string } {
  return {
    url: (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim(),
    anonKey: (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim(),
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  return Boolean(url && anonKey);
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!cachedClient) {
    const { url, anonKey } = getSupabaseConfig();
    cachedClient = createClient(url, anonKey, {
      auth: {
        storage: secureAuthStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}
