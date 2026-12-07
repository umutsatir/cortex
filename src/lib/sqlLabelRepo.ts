// The SQLite label repo, over any `SqlDb` (the Tauri database in the app, Node's SQLite in tests).
import type { Label } from '../types';
import type { LabelRepo } from './labelRepo';
import { noChangeLog, type ChangeLog } from './changeLog';
import type { SqlDb } from './sqlDb';

export function createSqlLabelRepo(getDb: () => Promise<SqlDb>, log: ChangeLog = noChangeLog): LabelRepo {
  return {
    getAll: async () => {
      const db = await getDb();
      // Labels moved from localStorage share one created_at; rowid keeps their old order.
      return db.select<Label[]>(
        'SELECT id, name, color FROM labels WHERE deleted_at IS NULL ORDER BY created_at ASC, rowid ASC',
      );
    },

    create: async ({ id, name, color }) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO labels (id, name, color, created_at, updated_at) VALUES ($1, $2, $3, $4, $4)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, color = excluded.color,
           updated_at = excluded.updated_at, deleted_at = NULL`,
        [id, name, color, now],
      );
      await log.record('label', id, { name, color, deleted_at: null });
    },

    // The row stays, marked, so a sync can tell other devices it's gone.
    delete: async (id) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.execute('UPDATE labels SET deleted_at = $2, updated_at = $2 WHERE id = $1', [id, now]);
      await log.record('label', id, { deleted_at: now });
    },
  };
}
