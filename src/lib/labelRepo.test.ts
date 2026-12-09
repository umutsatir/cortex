import { describe, expect, it } from 'vitest';
import { createMemoryLabelRepo, parseLegacyLabels, type LabelRepo } from './labelRepo';
import { createSqlLabelRepo } from './sqlLabelRepo';
import { runMigrations } from './migrations';
import { createTestDb } from '../test/sqlite';
import type { Label } from '../types';

const work: Label = { id: 'l1', name: 'Work', color: '#10B981' };
const home: Label = { id: 'l2', name: 'Home', color: '#EF4444' };

async function sqlRepo(initial: Label[]): Promise<LabelRepo> {
  const db = createTestDb();
  await runMigrations(db);
  const repo = createSqlLabelRepo(async () => db);
  for (const l of initial) await repo.create(l);
  return repo;
}

// Both repos must behave the same: the store is tested against memory, the app runs SQLite.
describe.each([
  ['memory', async (initial: Label[]) => createMemoryLabelRepo(initial)],
  ['sqlite', sqlRepo],
])('%s label repo', (_name, makeRepo) => {
  it('returns labels in the order they were made', async () => {
    const repo = await makeRepo([work]);
    await repo.create(home);
    expect(await repo.getAll()).toEqual([work, home]);
  });

  it('create with an existing id overwrites it', async () => {
    const repo = await makeRepo([work]);
    await repo.create({ ...work, name: 'Job' });
    expect(await repo.getAll()).toEqual([{ ...work, name: 'Job' }]);
  });

  it('delete hides the label; creating it again brings it back', async () => {
    const repo = await makeRepo([work, home]);
    await repo.delete('l1');
    await repo.delete('missing');
    expect(await repo.getAll()).toEqual([home]);
    await repo.create(work);
    expect((await repo.getAll()).map((l) => l.id).sort()).toEqual(['l1', 'l2']);
  });
});

describe('parseLegacyLabels', () => {
  it('reads the labels of an old persist save, dropping extra fields', () => {
    const raw = JSON.stringify({ state: { labels: [{ ...work, extra: 1 }, home] }, version: 1 });
    expect(parseLegacyLabels(raw)).toEqual([work, home]);
  });

  it('is empty without a save, without labels, or for broken entries', () => {
    expect(parseLegacyLabels(null)).toEqual([]);
    expect(parseLegacyLabels(JSON.stringify({ state: {}, version: 0 }))).toEqual([]);
    expect(parseLegacyLabels(JSON.stringify({ state: { labels: [{ id: 1 }, work] } }))).toEqual([work]);
  });

  it('is empty for a damaged save', () => {
    const error = console.error;
    console.error = () => {}; // expected log; keeps the test output clean
    expect(parseLegacyLabels('{not json')).toEqual([]);
    console.error = error;
  });
});
