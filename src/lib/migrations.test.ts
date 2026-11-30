import { describe, expect, it } from 'vitest';
import { MIGRATIONS, pendingMigrations, type Migration } from './migrations';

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
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(/^CREATE TABLE IF NOT EXISTS tasks \(id TEXT PRIMARY KEY, title TEXT NOT NULL, /);
    for (const col of V050_COLUMNS) expect(statements[0]).toMatch(new RegExp(`[( ]${col} `));
  });

  it('an existing v0.5.0 database (user_version 0, every column) runs no statements', () => {
    expect(plan(0, V050_COLUMNS)).toEqual([]);
  });

  it('an older database gets only the missing columns added', () => {
    expect(plan(0, [...OLDEST_COLUMNS, 'due_date', 'notes'])).toEqual([
      'ALTER TABLE tasks ADD COLUMN estimated_minutes INTEGER',
      'ALTER TABLE tasks ADD COLUMN priority TEXT',
      'ALTER TABLE tasks ADD COLUMN label TEXT',
      'ALTER TABLE tasks ADD COLUMN recurrence TEXT',
      'ALTER TABLE tasks ADD COLUMN completed_at TEXT',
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
