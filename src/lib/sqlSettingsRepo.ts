// The SQLite settings repo, over any `SqlDb` (the Tauri database in the app, Node's SQLite in tests).
import type { SettingRow } from './settings';
import type { SettingsRepo } from './settingsRepo';
import { noChangeLog, type ChangeLog } from './changeLog';
import type { SqlDb } from './sqlDb';

export function createSqlSettingsRepo(getDb: () => Promise<SqlDb>, log: ChangeLog = noChangeLog): SettingsRepo {
  return {
    getAll: async () => {
      const db = await getDb();
      return db.select<SettingRow[]>('SELECT key, value FROM settings ORDER BY key');
    },

    set: async (key, value) => {
      const db = await getDb();
      await db.execute(
        `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [key, value, new Date().toISOString()],
      );
      await log.record('setting', key, { value: JSON.parse(value) as unknown });
    },

    setDefault: async (key, value) => {
      const db = await getDb();
      // The epoch date makes the first sync upload it with the lowest possible time (see `prepareSync`).
      await db.execute(
        "INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, '1970-01-01T00:00:00.000Z') ON CONFLICT(key) DO NOTHING",
        [key, value],
      );
    },
  };
}
