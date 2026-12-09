// The SQLite task repo, over any `SqlDb` (the Tauri database in the app, Node's SQLite in tests).
import type { Task, TaskUpdate } from '../types';
import { noChangeLog, type ChangeLog } from './changeLog';
import type { SqlDb } from './sqlDb';
import type { TaskRepo } from './taskRepo';

/** Every column a task writes, in table order. */
const COLUMNS = [
  'id',
  'title',
  'is_completed',
  'scheduled_date',
  'timebox_start',
  'timebox_end',
  'eisenhower_quadrant',
  'due_date',
  'estimated_minutes',
  'priority',
  'label',
  'notes',
  'recurrence',
  'completed_at',
  'created_at',
  'updated_at',
] as const satisfies readonly (keyof Task)[];

/** Columns `update` and `replace` may set (never `id` or `created_at`). */
const UPDATABLE = new Set<string>(COLUMNS.filter((c) => c !== 'id' && c !== 'created_at'));

type RawRow = Record<string, unknown>;

function rowToTask(row: RawRow): Task {
  return {
    id: row.id as string,
    title: row.title as string,
    is_completed: Boolean(row.is_completed),
    scheduled_date: (row.scheduled_date as string) ?? null,
    timebox_start: (row.timebox_start as string) ?? null,
    timebox_end: (row.timebox_end as string) ?? null,
    eisenhower_quadrant: (row.eisenhower_quadrant as Task['eisenhower_quadrant']) ?? null,
    due_date: (row.due_date as string) ?? null,
    estimated_minutes: row.estimated_minutes != null ? Number(row.estimated_minutes) : null,
    priority: (row.priority as Task['priority']) ?? null,
    label: (row.label as string) ?? null,
    notes: (row.notes as string) ?? null,
    recurrence: (row.recurrence as Task['recurrence']) ?? null,
    completed_at: (row.completed_at as string) ?? null,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string,
  };
}

/** The fields a sync carries: everything but the id and the local `updated_at`. */
const syncedFields = (fields: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(fields).filter(([k]) => k !== 'id' && k !== 'updated_at'));

/** SQLite has no booleans. */
const toSql = (v: unknown) => (typeof v === 'boolean' ? (v ? 1 : 0) : (v ?? null));

const params = (n: number, from = 1) => Array.from({ length: n }, (_, i) => `$${i + from}`).join(', ');

// Inserting an id that's already there (undoing a delete) overwrites the row and clears the mark.
const INSERT = `INSERT INTO tasks (${COLUMNS.join(', ')}) VALUES (${params(COLUMNS.length)})
  ON CONFLICT(id) DO UPDATE SET ${COLUMNS.filter((c) => c !== 'id')
    .map((c) => `${c} = excluded.${c}`)
    .join(', ')}, deleted_at = NULL`;

export function createSqlTaskRepo(getDb: () => Promise<SqlDb>, log: ChangeLog = noChangeLog): TaskRepo {
  /** `UPDATE tasks SET …` for the updatable fields in `fields`; does nothing when there are none. */
  async function setFields(id: string, fields: Record<string, unknown>) {
    const entries = Object.entries(fields).filter(([k]) => UPDATABLE.has(k));
    if (entries.length === 0) return;
    const db = await getDb();
    const sets = entries.map(([key], i) => `${key} = $${i + 2}`).join(', ');
    await db.execute(`UPDATE tasks SET ${sets} WHERE id = $1`, [id, ...entries.map(([, v]) => toSql(v))]);
    await log.record('task', id, syncedFields(Object.fromEntries(entries)));
  }

  return {
    getAll: async () => {
      const db = await getDb();
      const rows = await db.select<RawRow[]>('SELECT * FROM tasks WHERE deleted_at IS NULL ORDER BY created_at ASC');
      return rows.map(rowToTask);
    },

    create: async (task) => {
      const db = await getDb();
      await db.execute(
        INSERT,
        COLUMNS.map((c) => toSql(task[c])),
      );
      // `deleted_at` too: creating a deleted id (undo) must bring it back on other devices.
      await log.record('task', task.id, { ...syncedFields({ ...task }), deleted_at: null });
    },

    update: (id, updates: TaskUpdate) => setFields(id, { ...updates, updated_at: new Date().toISOString() }),

    // The row stays, marked, so a sync can tell other devices it's gone.
    delete: async (id) => {
      const db = await getDb();
      const now = new Date().toISOString();
      await db.execute('UPDATE tasks SET deleted_at = $2, updated_at = $2 WHERE id = $1', [id, now]);
      await log.record('task', id, { deleted_at: now });
    },

    replace: ({ id, created_at: _c, ...rest }) => setFields(id, rest),
  };
}
