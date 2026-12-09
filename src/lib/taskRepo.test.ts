import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryTaskRepo, type TaskRepo } from './taskRepo';
import { createSqlTaskRepo } from './sqlTaskRepo';
import { runMigrations } from './migrations';
import { makeTask, NOW, pinNow } from '../test/stores';
import { createTestDb } from '../test/sqlite';
import type { Task } from '../types';

beforeEach(() => {
  pinNow();
});
afterEach(() => {
  vi.useRealTimers();
});

async function sqlRepo(initial: Task[]): Promise<TaskRepo> {
  const db = createTestDb();
  await runMigrations(db);
  const repo = createSqlTaskRepo(async () => db);
  for (const t of initial) await repo.create(t);
  return repo;
}

// Both repos must behave the same: the store is tested against memory, the app runs SQLite.
describe.each([
  ['memory', async (initial: Task[]) => createMemoryTaskRepo(initial)],
  ['sqlite', sqlRepo],
])('%s task repo', (_name, makeRepo) => {
  it('returns tasks oldest first', async () => {
    const a = makeTask({ id: 'a', created_at: '2026-11-21T00:00:00.000Z' });
    const b = makeTask({ id: 'b', created_at: '2026-11-20T00:00:00.000Z' });
    const repo = await makeRepo([a]);
    await repo.create(b);
    expect((await repo.getAll()).map((t) => t.id)).toEqual(['b', 'a']);
  });

  it('keeps every field as written', async () => {
    const a = makeTask({
      id: 'a',
      is_completed: true,
      scheduled_date: '2026-11-26',
      timebox_start: '09:00',
      timebox_end: '10:00',
      eisenhower_quadrant: 'do_first',
      due_date: '2026-11-30',
      estimated_minutes: 45,
      priority: 'high',
      label: 'l1',
      notes: 'n',
      recurrence: 'daily',
      completed_at: '2026-11-26T09:00:00.000Z',
    });
    const repo = await makeRepo([a]);
    expect(await repo.getAll()).toEqual([a]);
  });

  it('update merges fields and stamps updated_at; unknown ids are ignored', async () => {
    const repo = await makeRepo([makeTask({ id: 'a', title: 'Old' })]);
    await repo.update('a', { title: 'New' });
    await repo.update('missing', { title: 'X' });
    expect(await repo.getAll()).toEqual([
      expect.objectContaining({ id: 'a', title: 'New', updated_at: NOW.toISOString() }),
    ]);
  });

  it('replace writes everything but created_at', async () => {
    const a = makeTask({ id: 'a', title: 'Old' });
    const repo = await makeRepo([a]);
    await repo.replace({ ...a, title: 'Back', created_at: 'changed' });
    expect(await repo.getAll()).toEqual([{ ...a, title: 'Back' }]);
  });

  it('delete hides the task; creating the same id brings it back as given (undo)', async () => {
    const a = makeTask({ id: 'a', title: 'Kept' });
    const repo = await makeRepo([a, makeTask({ id: 'b' })]);
    await repo.delete('a');
    expect((await repo.getAll()).map((t) => t.id)).toEqual(['b']);
    await repo.create(a);
    expect((await repo.getAll()).find((t) => t.id === 'a')).toEqual(a);
  });
});

describe('sqlite task repo', () => {
  it('keeps a deleted task as a marked row, stamped with the time', async () => {
    const db = createTestDb();
    await runMigrations(db);
    const repo = createSqlTaskRepo(async () => db);
    await repo.create(makeTask({ id: 'a' }));
    await repo.delete('a');
    const rows = await db.select<{ deleted_at: string; updated_at: string }[]>(
      'SELECT deleted_at, updated_at FROM tasks WHERE id = $1',
      ['a'],
    );
    expect(rows).toEqual([{ deleted_at: NOW.toISOString(), updated_at: NOW.toISOString() }]);
  });
});
