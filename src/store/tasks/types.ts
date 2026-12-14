import type { StoreApi } from 'zustand';
import type { Task, TaskUpdate, AppView } from '../../types';

/** How a set of tasks looked before a change; `null` means the task didn't exist. */
export type Snapshot = Map<string, Task | null>;

export interface UndoEntry {
  label: string;
  before: Snapshot;
  at: number;
  coalesceKey?: string;
  /** Extra state to restore that isn't on tasks (e.g. hidden suggestions). */
  onUndo?: () => void;
}

/** Which view, week, month and day are on screen. */
export interface NavigationSlice {
  currentView: AppView;
  currentWeekStart: Date;
  /** Month shown in the month view, `YYYY-MM`. */
  monthCursor: string;
  today: string;
  selectedTaskId: string | null;
  timeboxDate: string;
  showBrainDump: boolean;
  showTimebox: boolean;

  refreshDay: () => void;
  setView: (view: AppView) => void;
  navigateWeek: (direction: 'prev' | 'next') => void;
  navigateToToday: () => void;
  navigateMonth: (direction: 'prev' | 'next' | 'today') => void;
  /** Shows the week containing `date` and puts the timebox on it. */
  goToDate: (date: string) => void;
  selectTask: (id: string | null) => void;
  navigateTimeboxDate: (direction: 'prev' | 'next' | 'today') => void;
  toggleBrainDump: () => void;
  toggleTimebox: () => void;
}

export interface UndoSlice {
  undoStack: UndoEntry[];
  /** Runs `fn` so that all its changes undo together. */
  batch: (label: string, fn: () => Promise<void>, onUndo?: () => void) => Promise<void>;
  /** Reverts the last change; returns its label, or null when there's nothing to undo. */
  undo: () => Promise<string | null>;
}

export interface TaskStore extends NavigationSlice, UndoSlice {
  tasks: Task[];
  initialized: boolean;

  init: () => Promise<void>;
  /**
   * Reads `ids` again after another device's changes to them were written to storage. Only
   * those: re-reading everything could drop an edit made here meanwhile that isn't saved yet.
   */
  refresh: (ids: string[]) => Promise<void>;
  /** `extras.id` is for ids worked out from other data (the next occurrence); new tasks get a random one. */
  addTask: (title: string, extras?: Partial<Omit<Task, 'created_at' | 'updated_at'>>) => Promise<Task>;
  updateTask: (id: string, updates: TaskUpdate) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
  /** Adds the tasks as given, or overwrites the ones with their ids (import). */
  putTasks: (tasks: Task[]) => Promise<void>;
}

export type SetTasks = StoreApi<TaskStore>['setState'];
export type GetTasks = StoreApi<TaskStore>['getState'];
