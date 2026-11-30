import type { Task, TaskUpdate } from '../types';

/** Where tasks are stored. SQLite inside Tauri (see `db.ts`), memory in the browser and tests. */
export interface TaskRepo {
  getAll: () => Promise<Task[]>;
  create: (task: Task) => Promise<void>;
  /** Merges `updates` and sets `updated_at` to now. */
  update: (id: string, updates: TaskUpdate) => Promise<void>;
  delete: (id: string) => Promise<void>;
  /** Writes every editable field of `task` back (used by undo). */
  replace: (task: Task) => Promise<void>;
}

/** Keeps tasks for the lifetime of the page; nothing survives a reload. */
export function createMemoryTaskRepo(initial: Task[] = []): TaskRepo {
  const rows = new Map(initial.map((t) => [t.id, t]));
  return {
    getAll: async () => [...rows.values()].sort((a, b) => a.created_at.localeCompare(b.created_at)),
    create: async (task) => {
      rows.set(task.id, task);
    },
    update: async (id, updates) => {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, ...updates, updated_at: new Date().toISOString() });
    },
    delete: async (id) => {
      rows.delete(id);
    },
    replace: async (task) => {
      const row = rows.get(task.id);
      if (row) rows.set(task.id, { ...task, created_at: row.created_at });
    },
  };
}
