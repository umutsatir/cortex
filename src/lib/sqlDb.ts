/**
 * The part of tauri-plugin-sql's `Database` that the repos and migrations use, so tests can
 * run the same SQL against Node's built-in SQLite (see `test/sqlite.ts`).
 * Parameters are `$1`, `$2`, … in order.
 */
export interface SqlDb {
  select<T>(sql: string, params?: unknown[]): Promise<T>;
  execute(sql: string, params?: unknown[]): Promise<unknown>;
}
