import { describe, expect, it } from 'vitest';
import { createMemorySettingsRepo, type SettingsRepo } from './settingsRepo';
import { createSqlSettingsRepo } from './sqlSettingsRepo';
import { runMigrations } from './migrations';
import { createTestDb } from '../test/sqlite';

async function sqlRepo(): Promise<SettingsRepo> {
  const db = createTestDb();
  await runMigrations(db);
  return createSqlSettingsRepo(async () => db);
}

// Both repos must behave the same: the store is tested against memory, the app runs SQLite.
describe.each([
  ['memory', async () => createMemorySettingsRepo()],
  ['sqlite', sqlRepo],
])('%s settings repo', (_name, makeRepo) => {
  it('stores values and replaces them by key', async () => {
    const repo = await makeRepo();
    await repo.set('language', '"en"');
    await repo.set('workStart', '540');
    await repo.set('language', '"tr"');
    const rows = await repo.getAll();
    expect(rows.sort((a, b) => a.key.localeCompare(b.key))).toEqual([
      { key: 'language', value: '"tr"' },
      { key: 'workStart', value: '540' },
    ]);
  });
});
