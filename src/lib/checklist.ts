// Checklist (subtask) logic shared by the store and the UI.
import type { Subtask } from '../types';
import { derivedId } from './ids';

/** The steps of `taskId`, in order. */
export function checklistOf(subtasks: Subtask[], taskId: string): Subtask[] {
  return subtasks.filter((s) => s.task_id === taskId).sort((a, b) => a.position - b.position);
}

/** Done and total steps of `taskId`; null when it has no checklist. */
export function checklistProgress(subtasks: Subtask[], taskId: string): { done: number; total: number } | null {
  const items = subtasks.filter((s) => s.task_id === taskId);
  return items.length === 0 ? null : { done: items.filter((s) => s.is_completed).length, total: items.length };
}

/** Position for a step added at the end. */
export const nextPosition = (items: Subtask[]) => Math.max(0, ...items.map((s) => s.position)) + 1;

/**
 * The checklist of a task copied to `toTaskId`, all unchecked (the next occurrence of a
 * repeating task). Ids come from the new task and the old step, so every device copies the same.
 */
export function copyChecklist(items: Subtask[], toTaskId: string): Subtask[] {
  return items.map((s) => ({ ...s, id: derivedId(toTaskId, s.id), task_id: toTaskId, is_completed: false }));
}
