import { beforeEach, describe, expect, it, vi } from 'vitest';

type Listener = (event: string, session: unknown) => void;

// A stand-in for the Supabase client: just the calls the account store makes.
const fake = vi.hoisted(() => {
  const state = {
    session: null as unknown,
    listener: null as Listener | null,
    row: null as unknown,
    rowError: null as unknown,
    otpError: null as unknown,
    functionError: null as unknown,
  };
  const client = {
    auth: {
      onAuthStateChange: (fn: Listener) => {
        state.listener = fn;
      },
      getSession: async () => ({ data: { session: state.session }, error: null }),
      signInWithOtp: vi.fn(async () => ({ error: state.otpError })),
      verifyOtp: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: () => ({
      select: () => ({ maybeSingle: async () => ({ data: state.row, error: state.rowError }) }),
    }),
    functions: { invoke: vi.fn(async () => ({ error: state.functionError })) },
  };
  return { state, client };
});
vi.mock('../lib/supabase', () => ({ supabase: () => fake.client, supabaseConfig: { url: 'https://x', anonKey: 'k' } }));

import { useAccountStore } from './accountStore';
import { usePlanStore } from './planStore';
import { FREE } from '../lib/plans';

const session = { user: { id: 'u1', email: 'me@example.com' } };
const pro = { plan: 'pro', paid_until: '2999-01-01' };

beforeEach(() => {
  Object.assign(fake.state, { session: null, row: null, rowError: null, otpError: null, functionError: null });
  usePlanStore.setState({ entitlement: FREE });
  useAccountStore.setState({ status: 'loading', email: null });
});

describe('accountStore', () => {
  it('starts signed in with the saved session and loads the plan', async () => {
    fake.state.session = session;
    fake.state.row = pro;
    await useAccountStore.getState().init();
    expect(useAccountStore.getState()).toMatchObject({ status: 'signed-in', email: 'me@example.com' });
    expect(usePlanStore.getState().entitlement).toEqual({ plan: 'pro', paidUntil: '2999-01-01' });
  });

  it('keeps the last known plan when the server can’t be reached', async () => {
    usePlanStore.setState({ entitlement: { plan: 'pro', paidUntil: '2999-01-01' } });
    fake.state.rowError = new Error('Failed to fetch');
    await useAccountStore.getState().refreshPlan();
    expect(usePlanStore.getState().entitlement.plan).toBe('pro');
  });

  it('follows sign-ins and sign-outs, dropping the plan on sign-out', async () => {
    await useAccountStore.getState().init(); // ran in the first test already; its listener stays
    fake.state.listener?.('SIGNED_IN', session);
    expect(useAccountStore.getState().status).toBe('signed-in');
    usePlanStore.setState({ entitlement: { plan: 'pro', paidUntil: '2999-01-01' } });
    fake.state.listener?.('SIGNED_OUT', null);
    expect(useAccountStore.getState().status).toBe('signed-out');
    expect(usePlanStore.getState().entitlement).toEqual(FREE);
  });

  it('signs out locally and goes back to free', async () => {
    useAccountStore.setState({ status: 'signed-in', email: 'me@example.com' });
    usePlanStore.setState({ entitlement: { plan: 'pro', paidUntil: '2999-01-01' } });
    await useAccountStore.getState().signOut();
    expect(fake.client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(useAccountStore.getState()).toMatchObject({ status: 'signed-out', email: null });
    expect(usePlanStore.getState().entitlement).toEqual(FREE);
  });

  it('passes sign-in errors on to the caller', async () => {
    fake.state.otpError = { code: 'over_email_send_rate_limit' };
    await expect(useAccountStore.getState().sendCode('me@example.com')).rejects.toEqual({
      code: 'over_email_send_rate_limit',
    });
  });

  it('stays signed in when deleting the account fails', async () => {
    useAccountStore.setState({ status: 'signed-in', email: 'me@example.com' });
    fake.state.functionError = new Error('down');
    await expect(useAccountStore.getState().deleteAccount()).rejects.toThrow('down');
    expect(useAccountStore.getState().status).toBe('signed-in');
  });
});
