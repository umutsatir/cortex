import { describe, expect, it } from 'vitest';
import { applyRemote, prepareSync, pullCursor, setPullCursor } from './sqlSync';
import { createSqlChangeLog } from './sqlChangeLog';
import { createSqlTaskRepo } from './sqlTaskRepo';
import { createSqlLabelRepo } from './sqlLabelRepo';
import { createSqlSettingsRepo } from './sqlSettingsRepo';
import { runMigrations } from './migrations';
import type { Change } from './changeLog';
import { createTestDb } from '../test/sqlite';
import { makeTask } from '../test/stores';

const NODE = 'b'.repeat(16);
const CLOCK = Date.parse('2030-01-01T00:00:00.000Z');
const at = (offset: number, counter = 0, ms = CLOCK + offset) =>
  `${String(ms).padStart(15, '0')}-${String(counter).padStart(5, '0')}-${NODE}`;

async function setup() {
  const db = createTestDb();
  await runMigrations(db);
  // The clock runs ahead of every `updated_at` written here, as the app's does.
  const log = createSqlChangeLog(
    async () => db,
    () => CLOCK,
  );
  return { db, log, tasks: createSqlTaskRepo(async () => db, log) };
}

const change = (field: string, value: unknown, hlc: string, rowId = 't1'): Change => ({
  entity: 'task',
  rowId,
  field,
  value,
  hlc,
});

describe('applyRemote', () => {
  it('creates a task from pulled fields', async () => {
    const { db, tasks } = await setup();
    const touched = await applyRemote(db, [
      change('title', 'From phone', at(2000)),
      change('is_completed', true, at(2000)),
      change('created_at', '2026-11-20T08:00:00.000Z', at(2000)),
      change('deleted_at', null, at(2000)),
    ]);
    expect(touched).toEqual(new Map([['task', new Set(['t1'])]]));
    expect(await tasks.getAll()).toMatchObject([
      { id: 't1', title: 'From phone', is_completed: true, created_at: '2026-11-20T08:00:00.000Z' },
    ]);
  });

  it('keeps the local value when it was written later, per field', async () => {
    const { db, log, tasks } = await setup();
    await tasks.create(makeTask({ id: 't1', title: 'Mine' })); // stamped at 1000 ms
    await applyRemote(db, [change('title', 'Older', at(-500)), change('notes', 'Newer', at(5000))]);
    expect(await tasks.getAll()).toMatchObject([{ title: 'Mine', notes: 'Newer' }]);
    // The pulled field is logged as pushed; the local title still waits to go up.
    const pending = await log.pending();
    expect(pending.some((c) => c.field === 'title')).toBe(true);
    expect(pending.some((c) => c.field === 'notes')).toBe(false);
  });

  it('applies a delete', async () => {
    const { db, tasks } = await setup();
    await tasks.create(makeTask({ id: 't1' }));
    await applyRemote(db, [change('deleted_at', '2026-12-01T00:00:00.000Z', at(5000))]);
    expect(await tasks.getAll()).toEqual([]);
  });

  it('writes labels and settings', async () => {
    const { db, log } = await setup();
    await applyRemote(db, [
      { entity: 'label', rowId: 'l1', field: 'name', value: 'Work', hlc: at(2000) },
      { entity: 'label', rowId: 'l1', field: 'color', value: '#10B981', hlc: at(2000) },
      { entity: 'setting', rowId: 'language', field: 'value', value: 'tr', hlc: at(2000) },
    ]);
    expect(await createSqlLabelRepo(async () => db, log).getAll()).toEqual([
      { id: 'l1', name: 'Work', color: '#10B981' },
    ]);
    expect(await createSqlSettingsRepo(async () => db, log).getAll()).toEqual([{ key: 'language', value: '"tr"' }]);
  });

  it('logs a field it doesn’t know without touching the tables', async () => {
    const { db } = await setup();
    const touched = await applyRemote(db, [change('color_of_the_future', 'x', at(2000))]);
    expect(touched).toEqual(new Map());
    expect(await db.select('SELECT * FROM tasks')).toEqual([]);
    expect(await db.select('SELECT field FROM changes')).toEqual([{ field: 'color_of_the_future' }]);
  });
});

describe('applyRemote in bulk', () => {
  it('writes thousands of pulled fields with few statements', async () => {
    const { db, tasks } = await setup();
    let statements = 0;
    const counted = {
      select: (sql: string, params?: unknown[]) => (statements++, db.select(sql, params)),
      execute: (sql: string, params?: unknown[]) => (statements++, db.execute(sql, params)),
    } as typeof db;
    const changes = Array.from({ length: 500 }, (_, i) => [
      change('title', `Task ${i}`, at(1000), `t${i}`),
      change('notes', null, at(1000), `t${i}`),
      change('is_completed', false, at(1000), `t${i}`),
      change('created_at', '2026-11-20T08:00:00.000Z', at(1000), `t${i}`),
      change('deleted_at', null, at(1000), `t${i}`),
    ]).flat();
    await applyRemote(counted, changes);
    expect(await tasks.getAll()).toHaveLength(500);
    expect(statements).toBeLessThan(530); // ~1 per row, instead of 4 per field (10,000)
  });
});

describe('prepareSync', () => {
  it('logs data from before the change log, timed at its last edit', async () => {
    const { db, log } = await setup();
    db.exec(`INSERT INTO tasks (id, title, is_completed, created_at, updated_at)
      VALUES ('old', 'Before sync', 1, '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z')`);
    await prepareSync(db, 'user-1');
    const pending = await log.pending();
    const title = pending.find((c) => c.rowId === 'old' && c.field === 'title');
    expect(title?.value).toBe('Before sync');
    expect(title?.hlc.startsWith(String(Date.parse('2026-01-02T00:00:00.000Z')).padStart(15, '0'))).toBe(true);
    expect(pending.find((c) => c.rowId === 'old' && c.field === 'is_completed')?.value).toBe(true);
  });

  it('queues everything once, keeping logged times, and does nothing the next time', async () => {
    const { db, log, tasks } = await setup();
    await tasks.create(makeTask({ id: 't1', title: 'Logged' }));
    const before = (await log.pending()).find((c) => c.field === 'title')!.hlc;
    await log.markPushed(await log.pending()); // pushed with an older design: value dropped
    expect(await prepareSync(db, 'user-1')).toBe('uploading');
    const title = (await log.pending()).find((c) => c.field === 'title')!;
    expect(title).toMatchObject({ value: 'Logged', hlc: before });

    await log.markPushed(await log.pending());
    await setPullCursor(db, 42);
    expect(await prepareSync(db, 'user-1')).toBe('ready');
    expect(await log.pending()).toEqual([]);
    expect(await pullCursor(db)).toBe(42);
  });

  it('sends again what an older version saved without logging it', async () => {
    const { db, log, tasks } = await setup();
    await tasks.create(makeTask({ id: 't1', title: 'Logged', recurrence: 'weekdays' }));
    await prepareSync(db, 'user-1');
    await log.markPushed(await log.pending());
    // Version 0.7 completes the task: no log entry, only the row and its updated_at change.
    db.exec(
      `UPDATE tasks SET is_completed = 1, recurrence = NULL, updated_at = '2030-06-01T10:00:00.000Z' WHERE id = 't1'`,
    );
    await db.execute("UPDATE sync_meta SET value = 'user-1#2' WHERE key = 'sync_account'");

    expect(await prepareSync(db, 'user-1')).toBe('uploading');
    const pending = await log.pending();
    const field = (name: string) => pending.find((c) => c.field === name)!;
    expect(field('is_completed').value).toBe(true);
    expect(field('recurrence').value).toBeNull();
    expect(field('recurrence').hlc.startsWith(String(Date.parse('2030-06-01T10:00:00.000Z')).padStart(15, '0'))).toBe(
      true,
    );
  });

  it('keeps a field waiting to be pushed as it is, even if written while preparing', async () => {
    const { db, log, tasks } = await setup();
    await tasks.create(makeTask({ id: 't1', title: 'Old' }));
    await tasks.update('t1', { title: 'Newer' });
    const pending = (await log.pending()).find((c) => c.field === 'title')!;
    await prepareSync(db, 'user-1');
    expect((await log.pending()).find((c) => c.field === 'title')).toEqual(pending);
  });

  it('never uploads another account’s data to a new account, only what’s written after', async () => {
    const { db, log, tasks } = await setup();
    await tasks.create(makeTask({ id: 'a1', title: 'From A' }));
    await prepareSync(db, 'user-a');
    await log.markPushed(await log.pending());
    await tasks.create(makeTask({ id: 'a2', title: 'Unpushed of A' }));

    expect(await prepareSync(db, 'user-b')).toBe('other-account');
    expect(await log.pending()).toEqual([]);
    expect(await pullCursor(db)).toBe(0);

    const later = createSqlChangeLog(
      async () => db,
      () => 999_999,
    );
    await createSqlTaskRepo(async () => db, later).create(makeTask({ id: 'b1', title: 'From B' }));
    expect(new Set((await later.pending()).map((c) => c.rowId))).toEqual(new Set(['b1']));

    // A later full upload for B (new server format) still leaves A's records out.
    await db.execute("UPDATE sync_meta SET value = 'user-b#1' WHERE key = 'sync_account'");
    expect(await prepareSync(db, 'user-b')).toBe('uploading');
    expect(new Set((await later.pending()).map((c) => c.rowId))).toEqual(new Set(['b1']));
  });
});
