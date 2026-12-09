import { describe, expect, it } from 'vitest';
import { authErrorMessage, entitlementFromRow, isEmail, readCode, readSupabaseConfig, redirectUrl } from './account';
import { FREE } from './plans';

describe('readSupabaseConfig', () => {
  it('reads the project url and key', () => {
    const env = { VITE_SUPABASE_URL: 'https://abc.supabase.co/', VITE_SUPABASE_ANON_KEY: 'key' };
    expect(readSupabaseConfig(env)).toEqual({ url: 'https://abc.supabase.co', anonKey: 'key' });
  });

  it('is null when the build has no project, so the app runs as free', () => {
    expect(readSupabaseConfig({})).toBeNull();
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co' })).toBeNull();
    expect(readSupabaseConfig({ VITE_SUPABASE_URL: 'http://abc', VITE_SUPABASE_ANON_KEY: 'key' })).toBeNull();
  });
});

describe('sign-in input', () => {
  it('checks emails loosely', () => {
    expect(isEmail(' me@example.com ')).toBe(true);
    expect(isEmail('me@example')).toBe(false);
    expect(isEmail('me example.com')).toBe(false);
  });

  it('reads a typed or pasted code', () => {
    expect(readCode('123456')).toBe('123456');
    expect(readCode('123 456')).toBe('123456');
    expect(readCode('12345')).toBeNull();
    expect(readCode('12a456')).toBeNull();
  });

  it('sends the browser back to the loopback port with the attempt’s state', () => {
    expect(redirectUrl('s1')).toBe('http://127.0.0.1:53682/auth/callback?state=s1');
  });
});

describe('authErrorMessage', () => {
  it('words the errors the user can act on', () => {
    expect(authErrorMessage({ code: 'otp_expired' })).toBe('That code is wrong or has expired.');
    expect(authErrorMessage({ code: 'over_email_send_rate_limit' })).toBe(
      'Too many tries. Wait a minute, then try again.',
    );
    expect(authErrorMessage(new Error('Google sign-in was cancelled'))).toBe('Sign-in was cancelled.');
    expect(authErrorMessage('Apple sign-in timed out')).toBe('Sign-in took too long. Try again.');
    expect(authErrorMessage(new TypeError('Failed to fetch'))).toBe('Couldn’t reach Cortex. Check your connection.');
    expect(authErrorMessage(new Error('boom'))).toBe('Couldn’t sign in. Try again.');
    expect(authErrorMessage("Couldn't listen for the sign-in on port 53682: in use")).toBe(
      'Another app is using the sign-in port. Close it and try again.',
    );
    // Only that exact failure: other messages mentioning "port" are ordinary sign-in errors.
    expect(authErrorMessage(new Error('Unsupported provider: provider is not enabled'))).toBe(
      'Couldn’t sign in. Try again.',
    );
  });
});

describe('entitlementFromRow', () => {
  it('reads the plan the server keeps', () => {
    expect(entitlementFromRow({ plan: 'pro', paid_until: '2027-01-31' })).toEqual({
      plan: 'pro',
      paidUntil: '2027-01-31',
    });
  });

  it('is free without a row or with a bad one', () => {
    expect(entitlementFromRow(null)).toEqual(FREE);
    expect(entitlementFromRow({ plan: 'pro', paid_until: null })).toEqual(FREE);
  });
});
