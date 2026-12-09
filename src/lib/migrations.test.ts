import { describe, expect, it } from 'vitest';
import { MIGRATIONS, pendingMigrations, runMigrations, type Migration } from './migrations';
import { createTestDb } from '../test/sqlite';

/** Statements a database at `userVersion` with `columns` would run (columns unchanged in between). */
const plan = (userVersion: number, columns: string[]) =>
  pendingMigrations(userVersion).flatMap((m) => m.statements(new Set(columns)));

const V050_COLUMNS = [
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
  'created_at',
  'updated_at',
  'recurrence',
  'completed_at',
];
// The first table: before due dates, estimates, priorities, labels, notes, recurrence.
const OLDEST_COLUMNS = [
  'id',
  'title',
  'is_completed',
  'scheduled_date',
  'timebox_start',
  'timebox_end',
  'eisenhower_quadrant',
  'created_at',
  'updated_at',
];

describe('migrations', () => {
  it('versions are unique and ascending from 1', () => {
    expect(MIGRATIONS.map((m) => m.version)).toEqual(MIGRATIONS.map((_, i) => i + 1));
  });

  it('a fresh install creates the full tasks table', () => {
    const statements = plan(0, []);
    expect(statements).toHaveLength(9);
    expect(statements[0]).toMatch(/^CREATE TABLE IF NOT EXISTS tasks \(id TEXT PRIMARY KEY, title TEXT NOT NULL, /);
    for (const col of V050_COLUMNS) expect(statements[0]).toMatch(new RegExp(`[( ]${col} `));
  });

  it('an existing v0.5.0 database (user_version 0, every column) only gets the later changes', () => {
    expect(plan(0, V050_COLUMNS)).toEqual([
      'ALTER TABLE tasks ADD COLUMN deleted_at TEXT',
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS labels /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS settings /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS changes /),
      expect.stringMatching(/^CREATE INDEX IF NOT EXISTS changes_pending /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS sync_meta /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS subtasks /),
      expect.stringMatching(/^CREATE INDEX IF NOT EXISTS subtasks_task /),
    ]);
  });

  it('an older database gets only the missing columns added', () => {
    expect(plan(0, [...OLDEST_COLUMNS, 'due_date', 'notes'])).toEqual([
      'ALTER TABLE tasks ADD COLUMN estimated_minutes INTEGER',
      'ALTER TABLE tasks ADD COLUMN priority TEXT',
      'ALTER TABLE tasks ADD COLUMN label TEXT',
      'ALTER TABLE tasks ADD COLUMN recurrence TEXT',
      'ALTER TABLE tasks ADD COLUMN completed_at TEXT',
      'ALTER TABLE tasks ADD COLUMN deleted_at TEXT',
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS labels /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS settings /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS changes /),
      expect.stringMatching(/^CREATE INDEX IF NOT EXISTS changes_pending /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS sync_meta /),
      expect.stringMatching(/^CREATE TABLE IF NOT EXISTS subtasks /),
      expect.stringMatching(/^CREATE INDEX IF NOT EXISTS subtasks_task /),
    ]);
  });

  it('never adds a key or NOT NULL column to an existing table', () => {
    expect(plan(0, ['is_completed']).join('\n')).not.toMatch(/ADD COLUMN (id|title|created_at|updated_at) /);
  });

  it('a database already at the latest version runs nothing', () => {
    expect(pendingMigrations(MIGRATIONS.length)).toEqual([]);
    expect(pendingMigrations(MIGRATIONS.length + 3)).toEqual([]);
  });

  it('pending migrations run in version order, skipping those already applied', () => {
    const m = (version: number): Migration => ({ version, statements: () => [`v${version}`] });
    expect(pendingMigrations(1, [m(3), m(1), m(2)]).map((x) => x.version)).toEqual([2, 3]);
  });
});

// The same migrations against a real SQLite database (Node's built-in one).
describe('runMigrations', () => {
  const columnsOf = async (db: ReturnType<typeof createTestDb>) =>
    (await db.select<{ name: string }[]>('PRAGMA table_info(tasks)')).map((c) => c.name);
  const userVersion = async (db: ReturnType<typeof createTestDb>) =>
    (await db.select<{ user_version: number }[]>('PRAGMA user_version'))[0].user_version;

  it('a fresh install gets every column and the latest version', async () => {
    const db = createTestDb();
    await runMigrations(db);
    expect(await columnsOf(db)).toEqual([...V050_COLUMNS, 'deleted_at']);
    expect(
      await db.select(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('labels', 'settings', 'changes', 'sync_meta', 'subtasks') ORDER BY name",
      ),
    ).toEqual([
      { name: 'changes' },
      { name: 'labels' },
      { name: 'settings' },
      { name: 'subtasks' },
      { name: 'sync_meta' },
    ]);
    expect(await userVersion(db)).toBe(MIGRATIONS.length);
  });

  it('an old database keeps its rows and gains the missing columns', async () => {
    const db = createTestDb();
    db.exec(
      `CREATE TABLE tasks (${OLDEST_COLUMNS.map((c) => (c === 'id' ? 'id TEXT PRIMARY KEY' : `${c} TEXT`)).join(', ')})`,
    );
    db.exec(`INSERT INTO tasks (id, title, created_at, updated_at) VALUES ('a', 'Old task', 'c', 'u')`);
    await runMigrations(db);
    expect(new Set(await columnsOf(db))).toEqual(new Set([...V050_COLUMNS, 'deleted_at']));
    expect(await db.select('SELECT id, title, deleted_at FROM tasks')).toEqual([
      { id: 'a', title: 'Old task', deleted_at: null },
    ]);
    expect(await userVersion(db)).toBe(MIGRATIONS.length);
  });

  it('running twice changes nothing', async () => {
    const db = createTestDb();
    await runMigrations(db);
    await runMigrations(db);
    expect(await columnsOf(db)).toEqual([...V050_COLUMNS, 'deleted_at']);
  });
});
