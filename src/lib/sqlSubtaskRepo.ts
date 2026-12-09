// The SQLite checklist repo, over any `SqlDb` (the Tauri database in the app, Node's SQLite in tests).
import type { Subtask } from '../types';
import { noChangeLog, type ChangeLog } from './changeLog';
import type { SqlDb } from './sqlDb';
import type { SubtaskRepo } from './subtaskRepo';

type Row = Omit<Subtask, 'is_completed'> & { is_completed: number };

export function createSqlSubtaskRepo(getDb: () => Promise<SqlDb>, log: ChangeLog = noChangeLog): SubtaskRepo {
  return {
    getAll: async () => {
      const db = await getDb();
      const rows = await db.select<Row[]>(
        'SELECT id, task_id, title, is_completed, position FROM subtasks WHERE deleted_at IS NULL ORDER BY position',
      );
      return rows.map((r) => ({ ...r, is_completed: Boolean(r.is_completed), position: Number(r.position) }));
    },

    create: async ({ id, ...fields }) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.execute(
        `INSERT INTO subtasks (id, task_id, title, is_completed, position, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $6)
         ON CONFLICT(id) DO UPDATE SET task_id = excluded.task_id, title = excluded.title,
           is_completed = excluded.is_completed, position = excluded.position,
           updated_at = excluded.updated_at, deleted_at = NULL`,
        [id, fields.task_id, fields.title, fields.is_completed ? 1 : 0, fields.position, now],
      );
      await log.record('subtask', id, { ...fields, deleted_at: null });
    },

    update: async (id, updates) => {
      const entries = Object.entries(updates).filter(([k]) => ['title', 'is_completed', 'position'].includes(k));
      if (entries.length === 0) return;
      const db = await getDb();
      const sets = entries.map(([key], i) => `${key} = $${i + 3}`).join(', ');
      const values = entries.map(([, v]) => (typeof v === 'boolean' ? (v ? 1 : 0) : v));
      await db.execute(`UPDATE subtasks SET ${sets}, updated_at = $2 WHERE id = $1`, [
        id,
        new Date().toISOString(),
        ...values,
      ]);
      await log.record('subtask', id, Object.fromEntries(entries));
    },

    // The row stays, marked, so a sync can tell other devices it's gone.
    delete: async (id) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.execute('UPDATE subtasks SET deleted_at = $2, updated_at = $2 WHERE id = $1', [id, now]);
      await log.record('subtask', id, { deleted_at: now });
    },
  };
}
