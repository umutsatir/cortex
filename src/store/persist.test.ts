// Saved settings must load exactly as before: data written by older versions (no persist
// `version`, which zustand reads as 0) and the current shapes, through a real persist round trip.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The stores bind to their storage when they're created, so the stand-in goes in before any import.
const { items, invoke } = vi.hoisted(() => {
  const items = new Map<string, string>();
  const localStorage = {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => {
      items.set(k, v);
    },
    removeItem: (k: string) => {
      items.delete(k);
    },
  };
  // persist's default storage is `window.localStorage`; tests run in Node, without a window.
  Object.defineProperty(globalThis, 'window', { value: { localStorage }, configurable: true });
  return { items, invoke: vi.fn() };
});
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...args: unknown[]) => invoke(...args) }));

import { useGeneralStore } from './generalStore';
import { useLabelStore } from './labelStore';
import { useThemeStore } from './themeStore';
import { useIntegrationStore } from './integrationStore';

type PersistedStore = {
  getState: () => object;
  setState: (s: object, replace: true) => void;
  persist: { rehydrate: () => Promise<void> | void };
};

const stores = [useGeneralStore, useLabelStore, useThemeStore, useIntegrationStore] as unknown as PersistedStore[];
const initial = new Map(stores.map((s) => [s, s.getState()]));

/** Puts `raw` under `key` (as the app saved it) and hydrates `store` from it. */
async function load(store: unknown, key: string, raw: object) {
  const s = store as PersistedStore;
  s.setState(initial.get(s)!, true); // saves the defaults, so it goes before the fixture
  items.set(key, JSON.stringify(raw));
  await s.persist.rehydrate();
}

const saved = (key: string) => JSON.parse(items.get(key) ?? 'null');
const data = (s: object) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function'));

beforeEach(() => {
  items.clear();
  invoke.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const fullGeneral = {
  language: 'tr',
  weekStartsOn: 0,
  defaultView: 'today',
  timeFormat: '12h',
  dateFormat: 'yyyy-MM-dd',
  workStart: 480,
  workEnd: 1020,
  breakMinutes: 15,
  warmUp: false,
  notifyEnabled: false,
  notifyLead: 10,
  showMenuBar: false,
  weeklyReview: false,
  weeklyReviewHour: 20,
  weeklyReviewShown: '2026-11-30',
  quickShortcut: false,
  quickShortcutKeys: 'Cmd+Shift+K',
  rolloverDismissed: '2026-11-25',
  hiddenSuggestions: ['t1', 't2'],
  matrixScope: 'all',
};

describe('cortex-general', () => {
  it('loads an unversioned save unchanged, every field', async () => {
    await load(useGeneralStore, 'cortex-general', { state: fullGeneral, version: 0 });
    expect(data(useGeneralStore.getState())).toEqual(fullGeneral);
  });

  it('loads a save with no version key at all the same way', async () => {
    await load(useGeneralStore, 'cortex-general', { state: fullGeneral });
    expect(data(useGeneralStore.getState())).toEqual(fullGeneral);
  });

  it('fills fields missing from old saves with the defaults (shallow merge)', async () => {
    const {
      quickShortcut: _a,
      quickShortcutKeys: _b,
      hiddenSuggestions: _c,
      matrixScope: _d,
      weeklyReview: _e,
      weeklyReviewHour: _f,
      weeklyReviewShown: _g,
      ...old
    } = fullGeneral;
    await load(useGeneralStore, 'cortex-general', { state: old, version: 0 });
    expect(data(useGeneralStore.getState())).toEqual({
      ...old,
      quickShortcut: true,
      quickShortcutKeys: 'Alt+Space',
      hiddenSuggestions: [],
      matrixScope: 'week',
      weeklyReview: true,
      weeklyReviewHour: 19,
      weeklyReviewShown: null,
    });
  });

  it('saves back as version 1 with the same data', async () => {
    await load(useGeneralStore, 'cortex-general', { state: fullGeneral, version: 0 });
    expect(saved('cortex-general')).toEqual({ state: fullGeneral, version: 1 });
    await load(useGeneralStore, 'cortex-general', saved('cortex-general'));
    expect(data(useGeneralStore.getState())).toEqual(fullGeneral);
  });
});

describe('cortex-labels', () => {
  const labels = [
    { id: 'l1', name: 'Deep work', color: '#10B981' },
    { id: 'l2', name: 'Home', color: '#EF4444' },
  ];

  it('loads an unversioned save unchanged and saves it back as version 1', async () => {
    await load(useLabelStore, 'cortex-labels', { state: { labels }, version: 0 });
    expect(useLabelStore.getState().labels).toEqual(labels);
    expect(saved('cortex-labels')).toEqual({ state: { labels }, version: 1 });
  });

  it('starts empty when the save has no labels', async () => {
    await load(useLabelStore, 'cortex-labels', { state: {}, version: 0 });
    expect(useLabelStore.getState().labels).toEqual([]);
  });
});

describe('cortex-theme', () => {
  it('loads an unversioned save unchanged and saves it back as version 1', async () => {
    await load(useThemeStore, 'cortex-theme', { state: { theme: 'dark', accent: 'rose' }, version: 0 });
    expect(data(useThemeStore.getState())).toEqual({ theme: 'dark', accent: 'rose' });
    expect(saved('cortex-theme')).toEqual({ state: { theme: 'dark', accent: 'rose' }, version: 1 });
  });

  it('fills a missing accent with the default', async () => {
    await load(useThemeStore, 'cortex-theme', { state: { theme: 'light' }, version: 0 });
    expect(data(useThemeStore.getState())).toEqual({ theme: 'light', accent: 'indigo' });
  });
});

describe('cortex-integrations', () => {
  const account = {
    id: 'google:me@gmail.com',
    provider: 'google',
    label: 'me@gmail.com',
    status: 'ok',
    error: null,
    calendars: [{ id: 'primary', name: 'Me', color: '#3b82f6', enabled: true }],
  };

  it('loads a version 2 save unchanged and writes back only accounts and recent months', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 26, 10, 0));
    const months = {
      'google:me@gmail.com|2026-08': { at: 1, events: [] },
      'google:me@gmail.com|2026-11': { at: 2, events: [] },
    };
    await load(useIntegrationStore, 'cortex-integrations', { state: { accounts: [account], months }, version: 2 });
    expect(useIntegrationStore.getState().accounts).toEqual([account]);
    expect(useIntegrationStore.getState().months).toEqual(months);

    useIntegrationStore.getState().clearConnectError(); // any change saves
    expect(items.get('cortex-integrations')).toBe(
      JSON.stringify({
        state: { accounts: [account], months: { 'google:me@gmail.com|2026-11': { at: 2, events: [] } } },
        version: 2,
      }),
    );
    expect(invoke).not.toHaveBeenCalled();
  });

  it('migrates the v0.2.0 flat Apple save and moves its password to the secret store', async () => {
    invoke.mockResolvedValue('apple:me@icloud.com');
    await load(useIntegrationStore, 'cortex-integrations', {
      state: {
        connected: true,
        email: 'Me@iCloud.com',
        password: 'secret',
        calendars: [{ id: 'c1', name: 'Home', href: '/home/', color: '#ff0000' }],
        disabledIds: [],
      },
      version: 1,
    });
    expect(useIntegrationStore.getState().accounts).toEqual([
      {
        id: 'apple:me@icloud.com',
        provider: 'apple',
        label: 'Me@iCloud.com',
        status: 'ok',
        error: null,
        calendars: [{ id: '/home/', name: 'Home', color: '#ff0000', enabled: true }],
      },
    ]);
    expect(invoke).toHaveBeenCalledWith('caldav_migrate_secret', { email: 'Me@iCloud.com', password: 'secret' });
    expect(items.get('cortex-integrations')).not.toContain('secret');
  });

  it('asks to reconnect when the legacy password cannot be moved', async () => {
    invoke.mockRejectedValue('keychain locked');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await load(useIntegrationStore, 'cortex-integrations', {
      state: { connected: true, email: 'me@icloud.com', password: 'secret' },
      version: 0,
    });
    await vi.waitFor(() => expect(useIntegrationStore.getState().accounts[0].status).toBe('needs_reauth'));
    expect(useIntegrationStore.getState().accounts[0].error).toBe('Please reconnect');
    log.mockRestore();
  });
});
