// The Cortex account: pure pieces of signing in (config, input checks, error wording) and
// reading the plan the server keeps for it. The Supabase client itself is in `supabase.ts`.
import { FREE, parseEntitlement, type Entitlement } from './plans';

/** Loopback port the browser comes back to; keep in sync with `AUTH_PORT` in `account.rs`. */
export const AUTH_PORT = 53682;

export type OAuthProvider = 'google' | 'apple';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/**
 * The project this build talks to, from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
 * Null when either is missing: the account is then unavailable and the app runs as free.
 */
export function readSupabaseConfig(env: Record<string, unknown>): SupabaseConfig | null {
  const url = env.VITE_SUPABASE_URL;
  const anonKey = env.VITE_SUPABASE_ANON_KEY;
  if (typeof url !== 'string' || typeof anonKey !== 'string' || !url.startsWith('https://') || !anonKey) return null;
  return { url: url.replace(/\/+$/, ''), anonKey };
}

/** Where Supabase sends the browser after Google or Apple; `state` ties it to this attempt. */
export const redirectUrl = (state: string) => `http://127.0.0.1:${AUTH_PORT}/auth/callback?state=${state}`;

export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** The digits of a sign-in code as typed or pasted ("123 456"); null until it's complete. */
export function readCode(text: string): string | null {
  const digits = text.replace(/\s+/g, '');
  return /^\d{6,10}$/.test(digits) ? digits : null;
}

/** The user-facing message (an i18n key) for a failed sign-in step. */
export function authErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined;
  const message = error instanceof Error ? error.message : String(error);
  if (code === 'otp_expired' || code === 'invalid_credentials') return 'That code is wrong or has expired.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit')
    return 'Too many tries. Wait a minute, then try again.';
  if (/cancelled/.test(message)) return 'Sign-in was cancelled.';
  if (/timed out/.test(message)) return 'Sign-in took too long. Try again.';
  if (/Couldn't listen for the sign-in on port/.test(message))
    return 'Another app is using the sign-in port. Close it and try again.';
  if (/fetch|network|Failed to/i.test(message)) return 'Couldn’t reach Cortex. Check your connection.';
  return 'Couldn’t sign in. Try again.';
}

/** A row of the `entitlements` table as an `Entitlement`; no row means the free plan. */
export function entitlementFromRow(row: unknown): Entitlement {
  if (typeof row !== 'object' || row === null) return FREE;
  const { plan, paid_until } = row as Record<string, unknown>;
  return parseEntitlement({ plan, paidUntil: paid_until });
}
