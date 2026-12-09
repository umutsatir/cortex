// The Supabase client, created on first use and only when this build has a project. Nothing
// here runs at startup for someone who never signs in.
import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';
import { invoke } from '@tauri-apps/api/core';
import { readSupabaseConfig } from './account';
import { isTauri } from './platform';

export const supabaseConfig = readSupabaseConfig(import.meta.env);

/** The session lives in the Keychain (see `account.rs`), never in the webview's localStorage. */
const keychainStorage: SupportedStorage = {
  getItem: (key) => invoke<string | null>('account_storage_get', { key }),
  setItem: (key, value) => invoke<void>('account_storage_set', { key, value }),
  removeItem: (key) => invoke<void>('account_storage_remove', { key }),
};

let client: SupabaseClient | null = null;

/** The client; null when this build has no Supabase project. */
export function supabase(): SupabaseClient | null {
  if (!supabaseConfig) return null;
  client ??= createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: false,
      persistSession: true,
      autoRefreshToken: true,
      // The browser (vite dev) has no Keychain; its session is only for trying things out.
      storage: isTauri ? keychainStorage : undefined,
    },
  });
  return client;
}
