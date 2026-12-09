// An in-memory SQLite database for tests, behind the same `SqlDb` interface the app's
// Tauri database has, so the repos and migrations run their real SQL.
import { DatabaseSync } from 'node:sqlite';
import type { SqlDb } from '../lib/sqlDb';

/** SQLite has no booleans or `undefined`; the Tauri plugin sends JSON values. */
const bind = (v: unknown) => (typeof v === 'boolean' ? (v ? 1 : 0) : (v ?? null));

export function createTestDb(): SqlDb & { exec: (sql: string) => void } {
  const db = new DatabaseSync(':memory:');
  // `$1` is a named parameter to SQLite; `?1` binds by position like the Tauri plugin does.
  const prepare = (sql: string) => db.prepare(sql.replace(/\$(\d+)/g, '?$1'));
  return {
    select: async <T>(sql: string, params: unknown[] = []) => prepare(sql).all(...params.map(bind)) as T,
    execute: async (sql: string, params: unknown[] = []) => prepare(sql).run(...params.map(bind)),
    /** Runs raw SQL, e.g. to build an old schema. */
    exec: (sql: string) => db.exec(sql),
  };
}
