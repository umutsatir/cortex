import type { Task, TaskUpdate } from '../../types';
import type { TaskRepo } from '../../lib/taskRepo';
import { createTaskRepo } from '../../lib/db';
import { translate } from '../../i18n';
import { toast, useToastStore } from '../toastStore';
import { useGeneralStore } from '../generalStore';
import type { GetTasks, SetTasks } from './types';

let repo: TaskRepo = createTaskRepo();

/** Swaps the storage (tests start each case with a fresh in-memory repo). */
export function setTaskRepo(next: TaskRepo) {
  repo = next;
}

export const taskRepo = () => repo;

/** Logs a storage failure and tells the user once, without throwing into the UI. */
export function reportStorageError(message: string, error: unknown) {
  console.error(`[tasks] ${message}`, error);
  const text = translate(message, useGeneralStore.getState().language);
  // A failing database fails every write; one toast on screen is enough.
  if (!useToastStore.getState().toasts.some((t) => t.text === text)) toast(text);
}

const SAVE_FAILED = 'Couldn’t save your change. It may be gone after Cortex restarts.';

/** Runs a write. On failure the in-memory change still happens, but the user is told. */
async function persist(write: () => Promise<void>) {
  try {
    await write();
  } catch (e) {
    reportStorageError(SAVE_FAILED, e);
  }
}

/** Store-and-state writes shared by the CRUD operations and undo (none of them record undo). */
export function createWrites(set: SetTasks, get: GetTasks) {
  return {
    insert: async (task: Task) => {
      await persist(() => repo.create(task));
      set((s) => ({ tasks: [...s.tasks, task] }));
    },

    patch: async (id: string, updates: TaskUpdate) => {
      const now = new Date().toISOString();
      await persist(() => repo.update(id, updates));
      set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...updates, updated_at: now } : t)) }));
    },

    remove: async (id: string) => {
      await persist(() => repo.delete(id));
      set((s) => ({
        tasks: s.tasks.filter((t) => t.id !== id),
        selectedTaskId: s.selectedTaskId === id ? null : s.selectedTaskId,
      }));
    },

    /** Puts `task` back exactly as it was. */
    restore: async (task: Task) => {
      await persist(() => repo.replace(task));
      set((s) => ({ tasks: s.tasks.map((t) => (t.id === task.id ? task : t)) }));
    },

    exists: (id: string) => get().tasks.some((t) => t.id === id),
  };
}

export type TaskWrites = ReturnType<typeof createWrites>;
