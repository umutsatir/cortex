// The task store: tasks and their CRUD + recurrence live here; the undo stack, the
// navigation state and the storage writes are in `./tasks/`.
import { create } from 'zustand';
import type { Task } from '../types';
import { nextOccurrence } from '../lib/recurrence';
import { todayYmd } from '../lib/date';
import { derivedId } from '../lib/ids';
import { createNavigationSlice } from './tasks/navigation';
import { createUndo } from './tasks/undo';
import { createWrites, taskRepo } from './tasks/writes';
import { reportStorageError } from './storageError';
import { useSubtaskStore } from './subtaskStore';
import type { TaskStore } from './tasks/types';
import { keepSelection, mergeById } from './mergeById';

export const useTaskStore = create<TaskStore>((set, get) => {
  const writes = createWrites(set, get);
  const { insert, patch, remove, restore, exists } = writes;
  const { record, slice: undoSlice } = createUndo(set, get, writes);

  return {
    ...createNavigationSlice(set),
    ...undoSlice,
    tasks: [],
    initialized: false,

    init: async () => {
      if (get().initialized) return;
      try {
        const tasks = await taskRepo().getAll();
        set({ tasks, initialized: true });
      } catch (e) {
        reportStorageError('Couldn’t load your tasks.', e);
        set({ initialized: true });
      }
    },

    refresh: async (ids) => {
      try {
        const want = new Set(ids);
        const fresh = (await taskRepo().getAll()).filter((t) => want.has(t.id));
        set((s) => ({
          tasks: mergeById(s.tasks, want, fresh),
          selectedTaskId: keepSelection(s.selectedTaskId, want, fresh),
        }));
      } catch (e) {
        reportStorageError('Couldn’t load your tasks.', e);
      }
    },

    addTask: async (title, extras = {}) => {
      const now = new Date().toISOString();
      const task: Task = {
        id: crypto.randomUUID(),
        title,
        is_completed: false,
        scheduled_date: null,
        timebox_start: null,
        timebox_end: null,
        eisenhower_quadrant: null,
        due_date: null,
        estimated_minutes: null,
        priority: null,
        label: null,
        notes: null,
        recurrence: null,
        completed_at: null,
        created_at: now,
        updated_at: now,
        ...extras,
      };
      record('Add task', [task.id]);
      await insert(task);
      return task;
    },

    updateTask: async (id, updates) => {
      const fields = Object.keys(updates).sort().join(',');
      record('Edit task', [id], `${id}|${fields}`);
      await patch(id, updates);
    },

    putTasks: async (list) => {
      record(
        'Import backup',
        list.map((t) => t.id),
      );
      for (const task of list) await (exists(task.id) ? restore(task) : insert(task));
    },

    deleteTask: async (id) => {
      record('Delete task', [id]);
      await remove(id);
    },

    toggleComplete: async (id) => {
      const task = get().tasks.find((t) => t.id === id);
      if (!task) return;
      const done = !task.is_completed;

      // A repeating task hands its rule to the next occurrence when it's checked off. A rule
      // this version can't read (from a newer one) stays on the task, which just completes.
      const today = todayYmd();
      const next =
        done && task.recurrence ? nextOccurrence(task.recurrence, task.scheduled_date ?? today, today) : null;
      if (next) {
        // The next occurrence gets the checklist, unchecked; undo removes those copies again.
        const nextId = derivedId(id, 'next');
        let copies: string[] = [];
        const removeCopies = () => copies.forEach((c) => useSubtaskStore.getState().remove(c));
        await get().batch(
          'Complete task',
          async () => {
            // Snapshot the original too, so undo reopens it with its rule (not just the new copy).
            record('Complete task', [id]);
            await patch(id, { is_completed: true, completed_at: new Date().toISOString(), recurrence: null });
            const { id: _id, created_at: _c, updated_at: _u, ...rest } = task;
            await get().addTask(task.title, {
              ...rest,
              // From the completed task's id, so two devices completing it make one next occurrence.
              id: nextId,
              is_completed: false,
              completed_at: null,
              scheduled_date: next,
              due_date: null,
            });
            copies = useSubtaskStore
              .getState()
              .copy(id, nextId)
              .map((c) => c.id);
          },
          removeCopies,
        );
        return;
      }

      record(done ? 'Complete task' : 'Reopen task', [id]);
      await patch(id, { is_completed: done, completed_at: done ? new Date().toISOString() : null });
    },
  };
});
