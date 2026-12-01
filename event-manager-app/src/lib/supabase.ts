/**
 * Supabase client configuration & connectivity helpers
 * Project URL: https://hcuohuhvrmrhhhaarkir.supabase.co
 * Reads EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY from environment
 * with project defaults for seamless Vercel & cross-platform deployment.
 */
import { createClient } from '@supabase/supabase-js';

export const DEFAULT_SUPABASE_URL = 'https://hcuohuhvrmrhhhaarkir.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_bnjSfKdyR1cYpoiuMUfscQ_bYIDkLEk';

export const SUPABASE_URL =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_SUPABASE_URL) ||
  DEFAULT_SUPABASE_URL;

export const SUPABASE_ANON_KEY =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_SUPABASE_ANON_KEY) ||
  DEFAULT_SUPABASE_ANON_KEY;

export function isSupabaseEnabled(): boolean {
  const flag =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_USE_SUPABASE : undefined;
  if (flag === 'false') return false;
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      !SUPABASE_URL.includes('placeholder') &&
      !SUPABASE_ANON_KEY.includes('placeholder')
  );
}

// Memory fallback storage adapter safe for SSR and Node.js test environments
const memoryStore = new Map<string, string>();
const safeAuthStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return memoryStore.get(key) ?? null;
      }
    }
    return memoryStore.get(key) ?? null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch {
        memoryStore.set(key, value);
        return;
      }
    }
    memoryStore.set(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      try {
        window.localStorage.removeItem(key);
        return;
      } catch {
        memoryStore.delete(key);
        return;
      }
    }
    memoryStore.delete(key);
  },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: safeAuthStorage,
    autoRefreshToken: typeof window !== 'undefined',
    persistSession: typeof window !== 'undefined',
    detectSessionInUrl: false,
  },
});

export interface SupabaseHealthStatus {
  configured: boolean;
  connected: boolean;
  tablesReady: boolean;
  projectUrl: string;
  message: string;
}

/**
 * Checks whether the Supabase project is reachable and whether app tables have been migrated.
 */
export async function checkSupabaseConnection(): Promise<SupabaseHealthStatus> {
  if (!isSupabaseEnabled()) {
    return {
      configured: false,
      connected: false,
      tablesReady: false,
      projectUrl: SUPABASE_URL,
      message: 'Supabase disabled by environment config.',
    };
  }

  try {
    const { error } = await supabase.from('bookings').select('id').limit(1);
    if (!error) {
      return {
        configured: true,
        connected: true,
        tablesReady: true,
        projectUrl: SUPABASE_URL,
        message: 'Connected to Supabase PostgreSQL with active schema.',
      };
    }

    const msg = error.message || '';
    if (msg.toLowerCase().includes('fetch failed') || msg.toLowerCase().includes('network')) {
      return {
        configured: true,
        connected: false,
        tablesReady: false,
        projectUrl: SUPABASE_URL,
        message: `Offline / unreachable: ${msg}`,
      };
    }

    if (
      msg.includes('relation') ||
      msg.includes('does not exist') ||
      msg.includes('Could not find the table') ||
      error.code === '42P01' ||
      error.code === 'PGRST205'
    ) {
      return {
        configured: true,
        connected: true,
        tablesReady: false,
        projectUrl: SUPABASE_URL,
        message:
          'Connected to Supabase, but tables are not migrated yet. Run supabase/migrations/20261201000000_full_app_schema_and_seed.sql in Supabase SQL Editor.',
      };
    }

    return {
      configured: true,
      connected: true,
      tablesReady: false,
      projectUrl: SUPABASE_URL,
      message: `Supabase responded: ${msg}`,
    };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      tablesReady: false,
      projectUrl: SUPABASE_URL,
      message: err instanceof Error ? err.message : 'Network error connecting to Supabase',
    };
  }
}

export type { User, Session } from '@supabase/supabase-js';
