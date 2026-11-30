import Database from '@tauri-apps/plugin-sql';
import type { Task, TaskUpdate } from '../types';
import { pendingMigrations } from './migrations';
import { createMemoryTaskRepo, type TaskRepo } from './taskRepo';

// @ts-expect-error Tauri injects this global in the webview
const isTauri = typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);

let dbPromise: Promise<Database> | null = null;

function getDb(): Promise<Database> {
  if (!isTauri) return Promise.reject(new Error('Not running inside Tauri'));
  // One shared promise, so concurrent first calls don't run the migrations twice.
  dbPromise ??= openDb().catch((e: unknown) => {
    dbPromise = null; // let the next call try again
    throw e;
  });
  return dbPromise;
}

async function openDb(): Promise<Database> {
  const db = await Database.load('sqlite:cortex.db');
  await migrate(db);
  return db;
}

/** Runs the pending migrations in order, bumping `user_version` after each one. */
async function migrate(db: Database): Promise<void> {
  const [{ user_version }] = await db.select<{ user_version: number }[]>('PRAGMA user_version');
  for (const migration of pendingMigrations(user_version)) {
    // Re-read the columns each time: the previous migration may have changed them.
    const columns = await db.select<{ name: string }[]>('PRAGMA table_info(tasks)');
    for (const sql of migration.statements(new Set(columns.map((c) => c.name)))) {
      await db.execute(sql);
    }
    await db.execute(`PRAGMA user_version = ${migration.version}`);
  }
}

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

async function getAllTasks(): Promise<Task[]> {
  const db = await getDb();
  const rows = await db.select<RawRow[]>('SELECT * FROM tasks ORDER BY created_at ASC');
  return rows.map(rowToTask);
}

async function createTask(task: Task): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO tasks (id, title, is_completed, scheduled_date, timebox_start, timebox_end,
      eisenhower_quadrant, due_date, estimated_minutes, priority, label, notes, recurrence, completed_at,
      created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      task.id, task.title, task.is_completed ? 1 : 0,
      task.scheduled_date, task.timebox_start, task.timebox_end,
      task.eisenhower_quadrant, task.due_date, task.estimated_minutes,
      task.priority, task.label, task.notes, task.recurrence, task.completed_at,
      task.created_at, task.updated_at,
    ]
  );
}

const ALLOWED_UPDATE_FIELDS = [
  'title', 'is_completed', 'scheduled_date', 'timebox_start', 'timebox_end',
  'eisenhower_quadrant', 'due_date', 'estimated_minutes', 'priority', 'label', 'notes', 'recurrence', 'completed_at', 'updated_at',
] as const;

/** `UPDATE tasks SET …` for the allowed fields in `fields`; does nothing when there are none. */
async function setFields(id: string, fields: Record<string, unknown>): Promise<void> {
  const entries = Object.entries(fields).filter(([k]) =>
    ALLOWED_UPDATE_FIELDS.includes(k as (typeof ALLOWED_UPDATE_FIELDS)[number])
  );
  if (entries.length === 0) return;
  const db = await getDb();
  const setClauses = entries.map(([key], i) => `${key} = $${i + 2}`).join(', ');
  const values: unknown[] = [id, ...entries.map(([, v]) => (typeof v === 'boolean' ? (v ? 1 : 0) : v))];
  await db.execute(`UPDATE tasks SET ${setClauses} WHERE id = $1`, values);
}

const updateTask = (id: string, updates: TaskUpdate) =>
  setFields(id, { ...updates, updated_at: new Date().toISOString() });

const replaceTask = ({ id, created_at: _c, ...rest }: Task) => setFields(id, rest);

async function deleteTask(id: string): Promise<void> {
  const db = await getDb();
  await db.execute('DELETE FROM tasks WHERE id = $1', [id]);
}

const sqliteTaskRepo: TaskRepo = {
  getAll: getAllTasks,
  create: createTask,
  update: updateTask,
  delete: deleteTask,
  replace: replaceTask,
};

/** SQLite inside the app; in the browser (vite dev, tests) tasks live in memory only. */
export const createTaskRepo = (): TaskRepo => (isTauri ? sqliteTaskRepo : createMemoryTaskRepo());
