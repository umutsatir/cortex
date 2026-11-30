import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryTaskRepo } from './taskRepo';
import { makeTask, NOW, pinNow } from '../test/stores';

beforeEach(() => {
  pinNow();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('createMemoryTaskRepo', () => {
  it('returns tasks oldest first', async () => {
    const a = makeTask({ id: 'a', created_at: '2026-11-21T00:00:00.000Z' });
    const b = makeTask({ id: 'b', created_at: '2026-11-20T00:00:00.000Z' });
    const repo = createMemoryTaskRepo([a]);
    await repo.create(b);
    expect((await repo.getAll()).map((t) => t.id)).toEqual(['b', 'a']);
  });

  it('update merges fields and stamps updated_at; unknown ids are ignored', async () => {
    const repo = createMemoryTaskRepo([makeTask({ id: 'a', title: 'Old' })]);
    await repo.update('a', { title: 'New' });
    await repo.update('missing', { title: 'X' });
    expect(await repo.getAll()).toEqual([
      expect.objectContaining({ id: 'a', title: 'New', updated_at: NOW.toISOString() }),
    ]);
  });

  it('replace writes everything but created_at; delete removes', async () => {
    const a = makeTask({ id: 'a', title: 'Old' });
    const repo = createMemoryTaskRepo([a]);
    await repo.replace({ ...a, title: 'Back', created_at: 'changed' });
    expect(await repo.getAll()).toEqual([{ ...a, title: 'Back' }]);
    await repo.delete('a');
    expect(await repo.getAll()).toEqual([]);
  });
});
