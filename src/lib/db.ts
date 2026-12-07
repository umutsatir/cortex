import Database from '@tauri-apps/plugin-sql';
import { runMigrations } from './migrations';
import { isTauri } from './platform';
import { createSqlTaskRepo } from './sqlTaskRepo';
import { createMemoryTaskRepo, type TaskRepo } from './taskRepo';

let dbPromise: Promise<Database> | null = null;

function getDb(): Promise<Database> {
  if (!isTauri) return Promise.reject(new Error('Not running inside Tauri'));
  // One shared promise, so concurrent first calls don't run the migrations twice.
  dbPromise ??= openDb().catch((e: unknown) => {
    dbPromise = null; // let the next call try again
    throw e;
  });
  return dbPromise;
}

async function openDb(): Promise<Database> {
  const db = await Database.load('sqlite:cortex.db');
  await runMigrations(db);
  return db;
}

/** SQLite inside the app; in the browser (vite dev, tests) tasks live in memory only. */
export const createTaskRepo = (): TaskRepo => (isTauri ? createSqlTaskRepo(getDb) : createMemoryTaskRepo());
