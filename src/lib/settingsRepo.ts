import type { SettingRow } from './settings';

/** Where synced settings are stored. SQLite inside Tauri (see `db.ts`), memory in the browser and tests. */
export interface SettingsRepo {
  /** Every stored setting, value as JSON. */
  getAll: () => Promise<SettingRow[]>;
  /** Stores `value` (JSON) under `key`, replacing what was there. */
  set: (key: string, value: string) => Promise<void>;
}

/** Keeps settings for the lifetime of the page; nothing survives a reload. */
export function createMemorySettingsRepo(initial: SettingRow[] = []): SettingsRepo {
  const rows = new Map(initial.map((r) => [r.key, r.value]));
  return {
    getAll: async () => [...rows].map(([key, value]) => ({ key, value })),
    set: async (key, value) => {
      rows.set(key, value);
    },
  };
}
