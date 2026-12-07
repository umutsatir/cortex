import Database from '@tauri-apps/plugin-sql';
import { runMigrations } from './migrations';
import { isTauri } from './platform';
import { createSqlTaskRepo } from './sqlTaskRepo';
import { createSqlLabelRepo } from './sqlLabelRepo';
import { createMemoryLabelRepo, type LabelRepo } from './labelRepo';
import { createSqlSettingsRepo } from './sqlSettingsRepo';
import { createMemorySettingsRepo, type SettingsRepo } from './settingsRepo';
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

/** Same as tasks: SQLite inside the app, memory in the browser. */
export const createLabelRepo = (): LabelRepo => (isTauri ? createSqlLabelRepo(getDb) : createMemoryLabelRepo());

/** Synced settings: SQLite inside the app, memory in the browser. */
export const createSettingsRepo = (): SettingsRepo =>
  isTauri ? createSqlSettingsRepo(getDb) : createMemorySettingsRepo();
