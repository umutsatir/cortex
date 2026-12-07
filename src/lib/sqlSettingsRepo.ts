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
  };
}
