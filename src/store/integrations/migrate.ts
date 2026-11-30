// Persisted-state migrations for `cortex-integrations`.
import { appleAccountId } from './apple';
import type { CalendarAccount } from './types';
import type { MonthCache } from './eventCache';

export interface PersistedIntegrations {
  accounts: CalendarAccount[];
  months: MonthCache;
}

/** v0.2.0 (persist version < 2) stored one Apple account flat, including the password in plain text. */
export interface LegacyIntegrations {
  connected?: boolean;
  email?: string;
  password?: string;
  calendars?: { id: string; name: string; href: string; color: string }[];
  disabledIds?: string[];
}

export interface Migrated {
  state: PersistedIntegrations;
  /** Password to move into the native secret store after hydration. */
  legacySecret: { email: string; password: string } | null;
}

/** Turns the flat v0.2.0 shape into one Apple account; the event cache starts empty. */
export function fromLegacy(old: LegacyIntegrations): Migrated {
  if (!old.connected || !old.email) return { state: { accounts: [], months: {} }, legacySecret: null };
  const email = old.email.trim();
  const account: CalendarAccount = {
    id: appleAccountId(email),
    provider: 'apple',
    label: email,
    status: 'ok',
    error: null,
    calendars: (old.calendars ?? []).map((c) => ({
      id: c.href,
      name: c.name,
      color: c.color,
      enabled: !(old.disabledIds ?? []).includes(c.id),
    })),
  };
  return {
    state: { accounts: [account], months: {} },
    legacySecret: old.password ? { email, password: old.password } : null,
  };
}

export function migrateIntegrations(persisted: unknown, version: number): Migrated {
  if (version < 2) return fromLegacy(persisted as LegacyIntegrations);
  return { state: persisted as PersistedIntegrations, legacySecret: null };
}
