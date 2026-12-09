import type { Task, TaskUpdate } from '../types';

/** Where tasks are stored. SQLite inside Tauri (see `db.ts`), memory in the browser and tests. */
export interface TaskRepo {
  /** Every task that isn't deleted, oldest first. */
  getAll: () => Promise<Task[]>;
  /** Adds `task`; an id that was deleted comes back with these fields (used by undo). */
  create: (task: Task) => Promise<void>;
  /** Merges `updates` and sets `updated_at` to now. */
  update: (id: string, updates: TaskUpdate) => Promise<void>;
  /** Marks the task deleted; it no longer appears in `getAll`. */
  delete: (id: string) => Promise<void>;
  /** Writes every editable field of `task` back (used by undo). */
  replace: (task: Task) => Promise<void>;
}

/** Keeps tasks for the lifetime of the page; nothing survives a reload. */
export function createMemoryTaskRepo(initial: Task[] = []): TaskRepo {
  const rows = new Map(initial.map((t) => [t.id, t]));
  const deleted = new Set<string>();
  return {
    getAll: async () =>
      [...rows.values()].filter((t) => !deleted.has(t.id)).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    create: async (task) => {
      rows.set(task.id, task);
      deleted.delete(task.id);
    },
    update: async (id, updates) => {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, ...updates, updated_at: new Date().toISOString() });
    },
    delete: async (id) => {
      const row = rows.get(id);
      if (!row) return;
      rows.set(id, { ...row, updated_at: new Date().toISOString() });
      deleted.add(id);
    },
    replace: async (task) => {
      const row = rows.get(task.id);
      if (row) rows.set(task.id, { ...task, created_at: row.created_at });
    },
  };
}
