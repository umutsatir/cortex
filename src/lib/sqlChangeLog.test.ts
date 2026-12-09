import { describe, expect, it } from 'vitest';
import { createSqlChangeLog } from './sqlChangeLog';
import { createSqlTaskRepo } from './sqlTaskRepo';
import { createSqlLabelRepo } from './sqlLabelRepo';
import { createSqlSettingsRepo } from './sqlSettingsRepo';
import { decodeHlc } from './hlc';
import { runMigrations } from './migrations';
import { createTestDb } from '../test/sqlite';
import { makeTask } from '../test/stores';

async function setup(now = () => 1000) {
  const db = createTestDb();
  await runMigrations(db);
  return { db, log: createSqlChangeLog(async () => db, now) };
}

const fields = (changes: { field: string; value: unknown }[]) =>
  Object.fromEntries(changes.map((c) => [c.field, c.value]));

describe('sql change log', () => {
  it('records fields with one time, and keeps only the newest value of a field', async () => {
    const { log } = await setup();
    await log.record('task', 'a', { title: 'Old', notes: null });
    await log.record('task', 'a', { title: 'New' });
    const pending = await log.pending();
    expect(fields(pending)).toEqual({ title: 'New', notes: null });
    const [notes, title] = pending;
    expect(notes.hlc < title.hlc).toBe(true);
  });

  it('times keep growing when the wall clock stands still, and across restarts', async () => {
    const { db, log } = await setup(() => 1000);
    await log.record('label', 'l', { name: 'A' });
    await log.record('label', 'l', { color: '#fff' });
    const restarted = createSqlChangeLog(
      async () => db,
      () => 500,
    );
    await restarted.record('label', 'l', { name: 'B' });
    const times = (await restarted.pending()).map((c) => decodeHlc(c.hlc));
    expect(times.map((t) => [t.ms, t.counter])).toEqual([
      [1000, 1],
      [1000, 2],
    ]);
    expect(new Set(times.map((t) => t.node)).size).toBe(1);
  });

  it('markPushed skips fields written again since', async () => {
    const { log } = await setup();
    await log.record('task', 'a', { title: 'One', notes: 'n' });
    const pushed = await log.pending();
    await log.record('task', 'a', { title: 'Two' });
    await log.markPushed(pushed);
    expect(await log.pending()).toEqual([expect.objectContaining({ field: 'title', value: 'Two' })]);
  });
});

describe('repos record their writes', () => {
  it('tasks: create with every synced field, update with the changed ones, delete as deleted_at', async () => {
    const { db, log } = await setup();
    const repo = createSqlTaskRepo(async () => db, log);
    const task = makeTask({ id: 'a', title: 'T', is_completed: false });
    await repo.create(task);
    const created = fields(await log.pending());
    expect(created).toMatchObject({ title: 'T', is_completed: false, deleted_at: null });
    expect(created).not.toHaveProperty('id');
    expect(created).not.toHaveProperty('updated_at');

    await log.markPushed(await log.pending());
    await repo.update('a', { title: 'U' });
    expect(fields(await log.pending())).toEqual({ title: 'U' });

    await log.markPushed(await log.pending());
    await repo.delete('a');
    expect(fields(await log.pending())).toEqual({ deleted_at: expect.any(String) });
  });

  it('labels and settings', async () => {
    const { db, log } = await setup();
    await createSqlLabelRepo(async () => db, log).create({ id: 'l', name: 'Work', color: '#000' });
    await createSqlSettingsRepo(async () => db, log).set('language', '"tr"');
    expect((await log.pending()).map(({ entity, rowId, field, value }) => [entity, rowId, field, value])).toEqual([
      ['label', 'l', 'name', 'Work'],
      ['label', 'l', 'color', '#000'],
      ['label', 'l', 'deleted_at', null],
      ['setting', 'language', 'value', 'tr'],
    ]);
  });
});
