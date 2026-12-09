// SQLite schema migrations, tracked with `PRAGMA user_version`.
//
// To change the schema, append a migration with the next version number. Never edit or
// reorder a shipped one: users' databases have already run it. `statements` gets the
// columns `tasks` has right before the migration runs, so it can skip work that's done.

import type { SqlDb } from './sqlDb';

export interface Migration {
  version: number;
  /** SQL to run, given the current columns of `tasks` (empty when the table doesn't exist). */
  statements: (columns: ReadonlySet<string>) => string[];
}

/** The `tasks` columns as of v0.5.0, in table order. */
const TASK_COLUMNS: [name: string, definition: string][] = [
  ['id', 'TEXT PRIMARY KEY'],
  ['title', 'TEXT NOT NULL'],
  ['is_completed', 'INTEGER DEFAULT 0'],
  ['scheduled_date', 'TEXT'],
  ['timebox_start', 'TEXT'],
  ['timebox_end', 'TEXT'],
  ['eisenhower_quadrant', 'TEXT'],
  ['due_date', 'TEXT'],
  ['estimated_minutes', 'INTEGER'],
  ['priority', 'TEXT'],
  ['label', 'TEXT'],
  ['notes', 'TEXT'],
  ['created_at', 'TEXT NOT NULL'],
  ['updated_at', 'TEXT NOT NULL'],
  ['recurrence', 'TEXT'],
  ['completed_at', 'TEXT'],
];

// In the table since the first release, and SQLite can't ADD a PRIMARY KEY or a
// NOT NULL column without a default, so these are never added to an existing table.
const ORIGINAL_COLUMNS = new Set(['id', 'title', 'created_at', 'updated_at']);

export const MIGRATIONS: Migration[] = [
  {
    // The full v0.5.0 schema. Databases from before migrations existed have user_version 0
    // and some or all of these columns; only the missing ones are added.
    version: 1,
    statements: (columns) => {
      if (columns.size === 0) {
        const defs = TASK_COLUMNS.map(([name, def]) => `${name} ${def}`).join(', ');
        return [`CREATE TABLE IF NOT EXISTS tasks (${defs})`];
      }
      return TASK_COLUMNS.filter(([name]) => !columns.has(name) && !ORIGINAL_COLUMNS.has(name)).map(
        ([name, def]) => `ALTER TABLE tasks ADD COLUMN ${name} ${def}`,
      );
    },
  },
  {
    // Deleting a task marks it instead of removing the row, so a sync can pass the delete on.
    version: 2,
    statements: (columns) => (columns.has('deleted_at') ? [] : ['ALTER TABLE tasks ADD COLUMN deleted_at TEXT']),
  },
  {
    // Labels move here from localStorage (see `store/labelStore.ts`), so they can sync with tasks.
    version: 3,
    statements: () => [
      `CREATE TABLE IF NOT EXISTS labels (id TEXT PRIMARY KEY, name TEXT NOT NULL, color TEXT NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT)`,
    ],
  },
  {
    // Settings that follow the account (see `lib/settings.ts`); the rest stay in localStorage.
    version: 4,
    statements: () => [
      'CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)',
    ],
  },
  {
    // The change log a sync pushes from (see `lib/sqlChangeLog.ts`) and this device's id.
    version: 5,
    statements: () => [
      `CREATE TABLE IF NOT EXISTS changes (entity TEXT NOT NULL, row_id TEXT NOT NULL, field TEXT NOT NULL,
        value TEXT, hlc TEXT NOT NULL, pushed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (entity, row_id, field))`,
      'CREATE INDEX IF NOT EXISTS changes_pending ON changes (hlc) WHERE pushed = 0',
      'CREATE TABLE IF NOT EXISTS sync_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
    ],
  },
  {
    // Checklist steps of a task, one row each so two devices editing different steps both win.
    version: 6,
    statements: () => [
      `CREATE TABLE IF NOT EXISTS subtasks (id TEXT PRIMARY KEY, task_id TEXT NOT NULL, title TEXT NOT NULL,
        is_completed INTEGER NOT NULL DEFAULT 0, position REAL NOT NULL,
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT)`,
      'CREATE INDEX IF NOT EXISTS subtasks_task ON subtasks (task_id)',
    ],
  },
];

/** Migrations a database at `userVersion` still has to run, in order. */
export function pendingMigrations(userVersion: number, migrations: Migration[] = MIGRATIONS): Migration[] {
  return migrations.filter((m) => m.version > userVersion).sort((a, b) => a.version - b.version);
}

/** Runs the pending migrations in order, bumping `user_version` after each one. */
export async function runMigrations(db: SqlDb, migrations: Migration[] = MIGRATIONS): Promise<void> {
  const [{ user_version }] = await db.select<{ user_version: number }[]>('PRAGMA user_version');
  for (const migration of pendingMigrations(user_version, migrations)) {
    // Re-read the columns each time: the previous migration may have changed them.
    const columns = await db.select<{ name: string }[]>('PRAGMA table_info(tasks)');
    for (const sql of migration.statements(new Set(columns.map((c) => c.name)))) {
      await db.execute(sql);
    }
    await db.execute(`PRAGMA user_version = ${migration.version}`);
  }
}
