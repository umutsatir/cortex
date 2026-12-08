import type { Subtask } from '../types';

export type SubtaskUpdate = Partial<Pick<Subtask, 'title' | 'is_completed' | 'position'>>;

/** Where checklist steps are stored. SQLite inside Tauri (see `db.ts`), memory in the browser and tests. */
export interface SubtaskRepo {
  /** Every step that isn't deleted, of every task. */
  getAll: () => Promise<Subtask[]>;
  /** Adds `subtask`, or overwrites the one with its id (and brings it back if deleted). */
  create: (subtask: Subtask) => Promise<void>;
  update: (id: string, updates: SubtaskUpdate) => Promise<void>;
  /** Marks the step deleted; it no longer appears in `getAll`. */
  delete: (id: string) => Promise<void>;
}

/** Keeps steps for the lifetime of the page; nothing survives a reload. */
export function createMemorySubtaskRepo(initial: Subtask[] = []): SubtaskRepo {
  const rows = new Map(initial.map((s) => [s.id, s]));
  const deleted = new Set<string>();
  return {
    getAll: async () => [...rows.values()].filter((s) => !deleted.has(s.id)),
    create: async (subtask) => {
      rows.set(subtask.id, subtask);
      deleted.delete(subtask.id);
    },
    update: async (id, updates) => {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, ...updates });
    },
    delete: async (id) => {
      if (rows.has(id)) deleted.add(id);
    },
  };
}
