// The signed-in Cortex account. Signing in is optional: it's only needed for paid features,
// so every operation here is started by the user or runs in the background, never blocking.
import { create } from 'zustand';
import { invoke } from '@tauri-apps/api/core';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { entitlementFromRow, redirectUrl, type OAuthProvider } from '../lib/account';
import { FREE } from '../lib/plans';
import { isTauri } from '../lib/platform';
import { supabase, supabaseConfig } from '../lib/supabase';
import { usePlanStore } from './planStore';

export type AccountStatus = 'unavailable' | 'loading' | 'signed-out' | 'signed-in';

interface AccountStore {
  status: AccountStatus;
  email: string | null;
  /** The account's id; sync keeps each account's data apart by it. */
  userId: string | null;
  /** Reads the saved session and follows sign-ins and sign-outs from then on. */
  init: () => Promise<void>;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signInWith: (provider: OAuthProvider) => Promise<void>;
  cancelSignIn: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  /** Asks the server for the plan; keeps the last known one when that fails (offline). */
  refreshPlan: () => Promise<void>;
}

/** The client, for operations the UI only offers when the account is available. */
function client(): SupabaseClient {
  const c = supabase();
  if (!c) throw new Error('This build has no Cortex account');
  return c;
}

let initialized = false;

/** Turns the code from a browser redirect into a session. */
async function exchange(code: string) {
  const { error } = await client().auth.exchangeCodeForSession(code);
  if (error) throw error;
}

/** Signs in when the emailed link is opened on this Mac; quietly stops if the code is typed instead. */
async function waitForEmailLink(state: string) {
  try {
    await exchange(await invoke<string>('account_browser_sign_in', { url: null, state, provider: 'Email' }));
  } catch (e) {
    if (!/cancelled|timed out/.test(String(e))) console.error('[account] Signing in from the email link failed', e);
  }
}

export const useAccountStore = create<AccountStore>((set, get) => {
  const follow = (session: Session | null) => {
    set({
      status: session ? 'signed-in' : 'signed-out',
      email: session?.user.email ?? null,
      userId: session?.user.id ?? null,
    });
  };

  return {
    // Not `supabase()`: the client is only created once the account is used.
    status: supabaseConfig ? 'loading' : 'unavailable',
    email: null,
    userId: null,

    init: async () => {
      const c = supabase();
      if (!c || initialized) return;
      initialized = true;
      c.auth.onAuthStateChange((event, session) => {
        follow(session);
        // Supabase asks not to await its calls inside this callback; the plan loads after it.
        if (event === 'SIGNED_IN') {
          get().cancelSignIn(); // frees the port if an emailed link was still awaited
          setTimeout(() => void get().refreshPlan(), 0);
        }
        if (event === 'SIGNED_OUT') usePlanStore.getState().setEntitlement(FREE);
      });
      const { data, error } = await c.auth.getSession();
      if (error) console.error('[account] Couldn’t read the saved session', error);
      follow(data.session);
      if (data.session) await get().refreshPlan();
    },

    sendCode: async (email) => {
      // The email has a code and, in the app, a link back to it: whichever the user uses.
      const state = crypto.randomUUID();
      const { error } = await client().auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true, emailRedirectTo: isTauri ? redirectUrl(state) : undefined },
      });
      if (error) throw error;
      if (isTauri) void waitForEmailLink(state);
    },

    verifyCode: async (email, code) => {
      const { error } = await client().auth.verifyOtp({ email: email.trim(), token: code, type: 'email' });
      if (error) throw error;
    },

    signInWith: async (provider) => {
      if (!isTauri) throw new Error(`${provider} sign-in needs the app`);
      const state = crypto.randomUUID();
      const { data, error } = await client().auth.signInWithOAuth({
        provider,
        options: { redirectTo: redirectUrl(state), skipBrowserRedirect: true },
      });
      if (error) throw error;
      const name = provider === 'google' ? 'Google' : 'Apple';
      await exchange(await invoke<string>('account_browser_sign_in', { url: data.url, state, provider: name }));
    },

    cancelSignIn: () => {
      if (isTauri) void invoke('account_cancel_sign_in').catch((e: unknown) => console.error('[account]', e));
    },

    signOut: async () => {
      // Local only: signing out must work offline, and other devices stay signed in.
      const { error } = await client().auth.signOut({ scope: 'local' });
      if (error) console.error('[account] Sign-out didn’t reach the server', error);
      usePlanStore.getState().setEntitlement(FREE);
      follow(null);
    },

    deleteAccount: async () => {
      const { error } = await client().functions.invoke('delete-account', { method: 'POST' });
      if (error) throw error;
      await get().signOut();
    },

    refreshPlan: async () => {
      const c = supabase();
      if (!c) return;
      const { data, error } = await c.from('entitlements').select('plan, paid_until').maybeSingle();
      if (error) {
        console.error('[account] Couldn’t load the plan; keeping the last known one', error);
        return;
      }
      usePlanStore.getState().setEntitlement(entitlementFromRow(data));
    },
  };
});
