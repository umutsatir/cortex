/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The Supabase project of the Cortex account; without it the account is unavailable. */
  readonly VITE_SUPABASE_URL?: string;
  /** Its publishable (anon) key: public by design, row level security guards the data. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
