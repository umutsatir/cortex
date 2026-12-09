import { describe, expect, it } from 'vitest';
import { createMemorySubtaskRepo, type SubtaskRepo } from './subtaskRepo';
import { createSqlSubtaskRepo } from './sqlSubtaskRepo';
import { createSqlChangeLog } from './sqlChangeLog';
import { runMigrations } from './migrations';
import { createTestDb } from '../test/sqlite';
import type { Subtask } from '../types';

const a: Subtask = { id: 'a', task_id: 't', title: 'Pack', is_completed: false, position: 1 };
const b: Subtask = { id: 'b', task_id: 't', title: 'Go', is_completed: true, position: 2 };

async function sqlRepo(): Promise<SubtaskRepo> {
  const db = createTestDb();
  await runMigrations(db);
  return createSqlSubtaskRepo(async () => db);
}

// Both repos must behave the same: the store is tested against memory, the app runs SQLite.
describe.each([
  ['memory', async () => createMemorySubtaskRepo()],
  ['sqlite', sqlRepo],
])('%s subtask repo', (_name, makeRepo) => {
  it('keeps every field, updates some, and hides deleted steps until created again', async () => {
    const repo = await makeRepo();
    await repo.create(a);
    await repo.create(b);
    await repo.update('a', { is_completed: true, title: 'Pack bag' });
    expect(await repo.getAll()).toEqual([{ ...a, is_completed: true, title: 'Pack bag' }, b]);
    await repo.delete('a');
    expect(await repo.getAll()).toEqual([b]);
    await repo.create(a);
    expect(await repo.getAll()).toEqual([a, b]);
  });
});

it('the sqlite repo records its writes for sync', async () => {
  const db = createTestDb();
  await runMigrations(db);
  const log = createSqlChangeLog(
    async () => db,
    () => 1000,
  );
  const repo = createSqlSubtaskRepo(async () => db, log);
  await repo.create(a);
  await repo.update('a', { is_completed: true });
  const fields = Object.fromEntries((await log.pending()).map((c) => [c.field, c.value]));
  expect(fields).toEqual({ task_id: 't', title: 'Pack', is_completed: true, position: 1, deleted_at: null });
});
