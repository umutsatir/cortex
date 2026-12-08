// Test helpers: pin "now" and reset the in-memory stores between tests.
// Each test gets a fresh in-memory task repo (see `resetStores`).
import { vi } from 'vitest';
import { startOfWeek } from 'date-fns';
import { useTaskStore } from '../store/taskStore';
import { useGeneralStore } from '../store/generalStore';
import { setLabelRepo, useLabelStore } from '../store/labelStore';
import { createMemoryLabelRepo } from '../lib/labelRepo';
import { setSettingsRepo } from '../store/settingsSync';
import { setSubtaskRepo, useSubtaskStore } from '../store/subtaskStore';
import { createMemorySubtaskRepo } from '../lib/subtaskRepo';
import { createMemorySettingsRepo } from '../lib/settingsRepo';
import { useToastStore } from '../store/toastStore';
import { setTaskRepo } from '../store/tasks/writes';
import { createMemoryTaskRepo } from '../lib/taskRepo';
import type { Task } from '../types';

const generalInitial = useGeneralStore.getState();
const labelInitial = useLabelStore.getState();

/** Thursday 2026-11-26, 10:00 Europe/Berlin (tests run with TZ=Europe/Berlin). */
export const TODAY = '2026-11-26';
export const NOW = new Date(2026, 10, 26, 10, 0);

/** Fakes only `Date`, so promises and timers behave normally. */
export function pinNow(at: Date = NOW) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at);
}

/** Moves the pinned clock forward by `ms`. */
export function advance(ms: number) {
  vi.setSystemTime(new Date(Date.now() + ms));
}

export function resetStores(today = TODAY) {
  setSettingsRepo(createMemorySettingsRepo());
  useGeneralStore.setState(generalInitial, true);
  useLabelStore.setState({ ...labelInitial, labels: [] }, true);
  setLabelRepo(createMemoryLabelRepo());
  useToastStore.setState({ toasts: [] });
  setTaskRepo(createMemoryTaskRepo());
  setSubtaskRepo(createMemorySubtaskRepo());
  useSubtaskStore.setState({ subtasks: [] });
  useTaskStore.setState({
    tasks: [],
    currentView: 'main',
    currentWeekStart: startOfWeek(new Date(`${today}T00:00:00`), { weekStartsOn: 1 }),
    monthCursor: today.slice(0, 7),
    today,
    initialized: false,
    selectedTaskId: null,
    timeboxDate: today,
    showBrainDump: true,
    showTimebox: true,
    undoStack: [],
  });
}

let n = 0;
/** A complete task with defaults; `over` wins. */
export function makeTask(over: Partial<Task> = {}): Task {
  n++;
  return {
    id: over.id ?? `t${n}`,
    title: `Task ${n}`,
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
    created_at: `2026-11-20T08:00:${String(n % 60).padStart(2, '0')}.000Z`,
    updated_at: '2026-11-20T08:00:00.000Z',
    ...over,
  };
}

export const tasks = () => useTaskStore.getState().tasks;
export const byId = (id: string) => tasks().find((t) => t.id === id);
export const toastTexts = () => useToastStore.getState().toasts.map((t) => t.text);
