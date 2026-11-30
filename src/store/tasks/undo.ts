import type { GetTasks, SetTasks, UndoEntry, UndoSlice } from './types';
import type { TaskWrites } from './writes';

const UNDO_LIMIT = 50;
/** Edits to the same field of the same task within this window undo as one step. */
const COALESCE_MS = 1500;

// The batch being recorded (see `batch`), so several changes undo in one step.
let openBatch: UndoEntry | null = null;

export function createUndo(set: SetTasks, get: GetTasks, writes: TaskWrites) {
  const push = (entry: UndoEntry) => set((s) => ({ undoStack: [...s.undoStack.slice(-(UNDO_LIMIT - 1)), entry] }));

  /** Records the state of `ids` before a change, unless this change merges into the last step. */
  const record = (label: string, ids: string[], coalesceKey?: string) => {
    const snap = (id: string) => get().tasks.find((t) => t.id === id) ?? null;
    if (openBatch) {
      for (const id of ids) if (!openBatch.before.has(id)) openBatch.before.set(id, snap(id));
      return;
    }
    const last = get().undoStack[get().undoStack.length - 1];
    if (coalesceKey && last?.coalesceKey === coalesceKey && Date.now() - last.at < COALESCE_MS) {
      last.at = Date.now();
      return;
    }
    push({ label, before: new Map(ids.map((id) => [id, snap(id)])), at: Date.now(), coalesceKey });
  };

  const slice: UndoSlice = {
    undoStack: [],

    batch: async (label, fn, onUndo) => {
      if (openBatch) {
        await fn();
        return;
      } // nested: join the outer batch
      const entry: UndoEntry = { label, before: new Map(), at: Date.now(), onUndo };
      openBatch = entry;
      try {
        await fn();
      } finally {
        openBatch = null;
        if (entry.before.size > 0 || onUndo) push(entry);
      }
    },

    undo: async () => {
      const entry = get().undoStack[get().undoStack.length - 1];
      if (!entry) return null;
      set((s) => ({ undoStack: s.undoStack.slice(0, -1) }));
      for (const [id, before] of entry.before) {
        const exists = writes.exists(id);
        if (before === null) {
          if (exists) await writes.remove(id);
        } else if (exists) {
          await writes.restore(before);
        } else {
          await writes.insert(before);
        }
      }
      entry.onUndo?.();
      return entry.label;
    },
  };

  return { record, slice };
}
