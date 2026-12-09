// Keeps the synced settings of `generalStore` in the database, where a sync can reach them.
// localStorage still holds every setting, so the first paint (and the quick window) has them
// without waiting for the database.
import { createSettingsRepo } from '../lib/db';
import { changedSettings, readSettings, SYNCED_SETTINGS } from '../lib/settings';
import type { SettingsRepo } from '../lib/settingsRepo';
import { useGeneralStore } from './generalStore';
import { reportStorageError, SAVE_FAILED } from './storageError';

let repo: SettingsRepo = createSettingsRepo();
let stopWriting: (() => void) | null = null;
let loads = 0;

/** Swaps the storage and stops writing to the old one (tests use a fresh in-memory repo). */
export function setSettingsRepo(next: SettingsRepo) {
  stopWriting?.();
  stopWriting = null;
  repo = next;
}

const write = (key: string, value: unknown) =>
  repo.set(key, JSON.stringify(value)).catch((e: unknown) => reportStorageError(SAVE_FAILED, e));

/**
 * Reads the synced settings from the database, first storing the ones it doesn't have yet
 * (from versions before 0.8, or added since), then writes every later change back.
 */
export async function loadSettings(): Promise<void> {
  setSettingsRepo(repo);
  // A newer call (StrictMode runs effects twice) takes over; this one must not subscribe too.
  const run = ++loads;
  try {
    const current = useGeneralStore.getState();
    const stored = readSettings(await repo.getAll(), SYNCED_SETTINGS, current);
    for (const key of SYNCED_SETTINGS.filter((k) => !(k in stored))) {
      await repo.set(key, JSON.stringify(current[key]));
    }
    useGeneralStore.setState(stored);
  } catch (e) {
    reportStorageError('Couldn’t load your settings.', e);
  }
  if (run !== loads) return;
  stopWriting = useGeneralStore.subscribe((next, prev) => {
    for (const [key, value] of changedSettings(SYNCED_SETTINGS, prev, next)) void write(key, value);
  });
}
