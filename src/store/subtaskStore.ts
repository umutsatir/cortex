// Checklist steps of every task. Undoable versions of these operations are in `lib/actions.ts`.
import { create } from 'zustand';
import type { Subtask } from '../types';
import { createSubtaskRepo } from '../lib/db';
import { checklistOf, copyChecklist, nextPosition } from '../lib/checklist';
import type { SubtaskRepo, SubtaskUpdate } from '../lib/subtaskRepo';
import { reportStorageError, SAVE_FAILED } from './storageError';
import { mergeById } from './mergeById';

let repo: SubtaskRepo = createSubtaskRepo();

/** Swaps the storage (tests start each case with a fresh in-memory repo). */
export function setSubtaskRepo(next: SubtaskRepo) {
  repo = next;
}

/** Writes in the background; on failure the in-memory change stays and the user is told. */
const persist = (write: Promise<void>) => void write.catch((e: unknown) => reportStorageError(SAVE_FAILED, e));

/** `items` added to `list`, replacing ones with the same id. */
const upsert = (list: Subtask[], items: Subtask[]) => [
  ...list.filter((s) => !items.some((i) => i.id === s.id)),
  ...items,
];

interface SubtaskStore {
  subtasks: Subtask[];
  load: () => Promise<void>;
  /** Reads `ids` again after another device changed them (see `taskStore.refresh`). */
  refresh: (ids: string[]) => Promise<void>;
  add: (taskId: string, title: string) => Subtask;
  update: (id: string, updates: SubtaskUpdate) => void;
  remove: (id: string) => void;
  /** Puts back steps exactly as given (undo). */
  restore: (items: Subtask[]) => void;
  /** Copies the checklist of one task to another, unchecked; returns the copies. */
  copy: (fromTaskId: string, toTaskId: string) => Subtask[];
}

export const useSubtaskStore = create<SubtaskStore>((set, get) => ({
  subtasks: [],

  load: async () => {
    try {
      set({ subtasks: await repo.getAll() });
    } catch (e) {
      reportStorageError('Couldn’t load your checklists.', e);
    }
  },

  refresh: async (ids) => {
    try {
      const want = new Set(ids);
      const fresh = (await repo.getAll()).filter((s) => want.has(s.id));
      set((s) => ({ subtasks: mergeById(s.subtasks, want, fresh) }));
    } catch (e) {
      reportStorageError('Couldn’t load your checklists.', e);
    }
  },

  add: (taskId, title) => {
    const item: Subtask = {
      id: crypto.randomUUID(),
      task_id: taskId,
      title,
      is_completed: false,
      position: nextPosition(checklistOf(get().subtasks, taskId)),
    };
    set((s) => ({ subtasks: [...s.subtasks, item] }));
    persist(repo.create(item));
    return item;
  },

  update: (id, updates) => {
    set((s) => ({ subtasks: s.subtasks.map((i) => (i.id === id ? { ...i, ...updates } : i)) }));
    persist(repo.update(id, updates));
  },

  remove: (id) => {
    set((s) => ({ subtasks: s.subtasks.filter((i) => i.id !== id) }));
    persist(repo.delete(id));
  },

  restore: (items) => {
    set((s) => ({ subtasks: upsert(s.subtasks, items) }));
    for (const item of items) persist(repo.create(item));
  },

  copy: (fromTaskId, toTaskId) => {
    const copies = copyChecklist(checklistOf(get().subtasks, fromTaskId), toTaskId);
    get().restore(copies);
    return copies;
  },
}));
