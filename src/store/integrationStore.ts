import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { monthBounds, shiftMonth } from '../lib/calendarEvents';
import { appleAccountId, connectApple, migrateAppleSecret } from './integrations/apple';
import { cancelGoogleConnect, connectGoogle, disconnectGoogle, isGoogleConfigured } from './integrations/google';
import { fetchEvents, listCalendars, removeCredentials } from './integrations/providers';
import { errText, failureStatus, toCalendars } from './integrations/accounts';
import { isFresh, monthKey, recentMonths, withoutAccount, type MonthCache } from './integrations/eventCache';
import { migrateIntegrations, type Migrated, type PersistedIntegrations } from './integrations/migrate';
import type { Calendar, CalendarAccount, ConnectResult, Provider } from './integrations/types';

export type { Calendar, CalendarAccount, Provider } from './integrations/types';

/** Total calendar accounts across providers. Reconnecting an existing one doesn't count. */
export const MAX_ACCOUNTS = 6;
const LIMIT_ERROR = `You can connect up to ${MAX_ACCOUNTS} calendar accounts.`;

// Requests in flight, so overlapping triggers (focus, navigation, prefetch) share one fetch.
const inFlight = new Map<string, Promise<void>>();
// Password found in pre-0.2.1 localStorage, moved to the native secret store once after hydration.
let legacyApple: Migrated['legacySecret'] = null;

interface IntegrationStore {
  accounts: CalendarAccount[];
  months: MonthCache; // keyed by monthKey()
  loading: number; // fetches in flight
  connecting: Provider | null;
  connectError: string | null;
  connectErrorFor: Provider | null;
  googleConfigured: boolean | null;

  connectApple: (email: string, password: string) => Promise<void>;
  connectGoogle: () => Promise<void>;
  cancelGoogle: () => void;
  checkGoogleConfigured: () => Promise<void>;
  disconnect: (accountId: string) => Promise<void>;
  refreshCalendars: (accountId: string) => Promise<void>;
  toggleCalendar: (accountId: string, calendarId: string) => void;
  setCalendarColor: (accountId: string, calendarId: string, color: string) => void;
  /** Loads the month containing `date` (and prefetches its neighbours) unless fresh. */
  ensureEvents: (date: string, opts?: { force?: boolean }) => Promise<void>;
  clearConnectError: () => void;
}

export const useIntegrationStore = create<IntegrationStore>()(
  persist(
    (set, get) => {
      const patchAccount = (id: string, patch: Partial<CalendarAccount>) =>
        set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));

      const dropMonths = (accountId: string) => set((s) => ({ months: withoutAccount(s.months, accountId) }));

      const findAccount = (id: string) => get().accounts.find((a) => a.id === id);

      const addAccount = (provider: Provider, r: ConnectResult) => {
        const existing = findAccount(r.accountId);
        const account: CalendarAccount = {
          id: r.accountId,
          provider,
          label: r.label,
          status: 'ok',
          error: null,
          calendars: toCalendars(r.calendars, existing?.calendars, (c) => provider === 'apple' || c.selected !== false),
        };
        set((s) => ({
          accounts: existing ? s.accounts.map((a) => (a.id === account.id ? account : a)) : [...s.accounts, account],
          connecting: null,
          connectError: null,
          connectErrorFor: null,
        }));
        dropMonths(account.id);
      };

      const updateCalendars = (accountId: string, change: (c: Calendar) => Calendar) => {
        const account = findAccount(accountId);
        if (!account) return false;
        patchAccount(accountId, { calendars: account.calendars.map(change) });
        return true;
      };

      async function fetchMonth(account: CalendarAccount, yearMonth: string, force: boolean) {
        const key = monthKey(account.id, yearMonth);
        if (!force && isFresh(get().months[key], Date.now())) return;
        if (account.status === 'needs_reauth') return;
        const existing = inFlight.get(key);
        if (existing) return existing;

        const calendarIds = account.calendars.filter((c) => c.enabled).map((c) => c.id);
        if (calendarIds.length === 0) {
          set((s) => ({ months: { ...s.months, [key]: { at: Date.now(), events: [] } } }));
          return;
        }

        const run = (async () => {
          set((s) => ({ loading: s.loading + 1 }));
          try {
            const result = await fetchEvents(account, calendarIds, monthBounds(yearMonth));
            set((s) => ({ months: { ...s.months, [key]: { at: Date.now(), events: result.events } } }));
            patchAccount(
              account.id,
              result.errors.length
                ? { status: 'error', error: result.errors.join('\n') }
                : { status: 'ok', error: null },
            );
          } catch (e) {
            patchAccount(account.id, failureStatus(e));
          } finally {
            set((s) => ({ loading: s.loading - 1 }));
            inFlight.delete(key);
          }
        })();
        inFlight.set(key, run);
        return run;
      }

      return {
        accounts: [],
        months: {},
        loading: 0,
        connecting: null,
        connectError: null,
        connectErrorFor: null,
        googleConfigured: null,

        connectApple: async (email, password) => {
          const { accounts } = get();
          const isNew = !accounts.some((a) => a.id === appleAccountId(email));
          if (isNew && accounts.length >= MAX_ACCOUNTS) {
            set({ connectError: LIMIT_ERROR, connectErrorFor: 'apple' });
            return;
          }
          set({ connecting: 'apple', connectError: null });
          try {
            addAccount('apple', await connectApple(email, password));
          } catch (e) {
            set({ connecting: null, connectError: errText(e), connectErrorFor: 'apple' });
          }
        },

        connectGoogle: async () => {
          // The account is only known after sign-in, so at the limit only a reconnect can start.
          const atLimit = () => get().accounts.length >= MAX_ACCOUNTS;
          if (atLimit() && !get().accounts.some((a) => a.provider === 'google' && a.status === 'needs_reauth')) {
            set({ connectError: LIMIT_ERROR, connectErrorFor: 'google' });
            return;
          }
          set({ connecting: 'google', connectError: null });
          try {
            const result = await connectGoogle();
            if (atLimit() && !findAccount(result.accountId)) {
              // Signed in to a different account than the one being reconnected: undo it.
              // The limit error below is what the user needs; a failed undo only leaves a token behind.
              await disconnectGoogle(result.accountId).catch((e) =>
                console.error('google_disconnect (over limit) failed:', e),
              );
              set({ connecting: null, connectError: LIMIT_ERROR, connectErrorFor: 'google' });
              return;
            }
            addAccount('google', result);
          } catch (e) {
            set({ connecting: null, connectError: errText(e), connectErrorFor: 'google' });
          }
        },

        cancelGoogle: () => {
          // Safe to ignore: the command can't fail on its own (it only wakes a pending sign-in),
          // and connectGoogle reports how the sign-in ended.
          cancelGoogleConnect().catch(() => {});
        },

        checkGoogleConfigured: async () => {
          try {
            set({ googleConfigured: await isGoogleConfigured() });
          } catch {
            // Only fails outside Tauri; there Google can't be connected anyway.
            set({ googleConfigured: false });
          }
        },

        disconnect: async (accountId) => {
          const account = findAccount(accountId);
          if (!account) return;
          try {
            await removeCredentials(account);
          } catch (e) {
            // The account is removed locally either way; log so a leftover secret is traceable.
            console.error(`Removing credentials of ${account.provider} account failed:`, e);
          }
          set((s) => ({ accounts: s.accounts.filter((a) => a.id !== accountId) }));
          dropMonths(accountId);
        },

        refreshCalendars: async (accountId) => {
          const account = findAccount(accountId);
          if (!account) return;
          try {
            const raw = await listCalendars(account);
            patchAccount(accountId, {
              calendars: toCalendars(raw, account.calendars, () => false),
              status: 'ok',
              error: null,
            });
            dropMonths(accountId);
          } catch (e) {
            patchAccount(accountId, failureStatus(e));
          }
        },

        toggleCalendar: (accountId, calendarId) => {
          if (updateCalendars(accountId, (c) => (c.id === calendarId ? { ...c, enabled: !c.enabled } : c))) {
            dropMonths(accountId);
          }
        },

        setCalendarColor: (accountId, calendarId, color) => {
          updateCalendars(accountId, (c) => (c.id === calendarId ? { ...c, color } : c));
        },

        ensureEvents: async (date, opts) => {
          const force = opts?.force ?? false;
          const yearMonth = date.slice(0, 7);
          await Promise.all(get().accounts.map((a) => fetchMonth(a, yearMonth, force)));
          // Prefetch neighbours so week/day navigation is instant. fetchMonth records its own errors.
          for (const adj of [shiftMonth(yearMonth, -1), shiftMonth(yearMonth, 1)]) {
            for (const a of get().accounts) void fetchMonth(a, adj, false);
          }
        },

        clearConnectError: () => set({ connectError: null, connectErrorFor: null }),
      };
    },
    {
      name: 'cortex-integrations',
      version: 2,
      partialize: (s): PersistedIntegrations => ({ accounts: s.accounts, months: recentMonths(s.months, new Date()) }),
      migrate: (persisted, version) => {
        const { state, legacySecret } = migrateIntegrations(persisted, version);
        if (legacySecret) legacyApple = legacySecret;
        return state;
      },
      onRehydrateStorage: () => () => {
        if (!legacyApple) return;
        const { email, password } = legacyApple;
        legacyApple = null;
        migrateAppleSecret(email, password).catch((e) => {
          // The password is gone from localStorage either way, so the user signs in again.
          console.error('caldav_migrate_secret failed:', e);
          const id = appleAccountId(email);
          useIntegrationStore.setState((s) => ({
            accounts: s.accounts.map((a) =>
              a.id === id ? { ...a, status: 'needs_reauth', error: 'Please reconnect' } : a,
            ),
          }));
        });
      },
    },
  ),
);
