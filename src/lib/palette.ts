// Search and grouping for the command palette (⌘K).
import type { ParsedTask } from './parseTask';
import type { Task } from '../types';

export type PaletteGroup = 'Tasks' | 'Go to' | 'Actions';

export interface PaletteItem {
  id: string;
  group: PaletteGroup;
  title: string;
  hint?: string;
  done?: boolean;
  run: () => void;
}

/** How many matching tasks the palette lists at most. */
export const MAX_TASK_RESULTS = 8;

/** Case- and accent-insensitive, so "calis" finds "Çalış". */
export function fold(s: string): string {
  return s.toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
}

/** Tasks whose title or notes contain the folded query: open ones first, then the latest date first. */
export function matchTasks(tasks: Task[], foldedQuery: string, limit = MAX_TASK_RESULTS): Task[] {
  if (!foldedQuery) return [];
  return tasks
    .filter((x) => fold(x.title).includes(foldedQuery) || (x.notes && fold(x.notes).includes(foldedQuery)))
    .sort(
      (a, b) =>
        Number(a.is_completed) - Number(b.is_completed) ||
        (b.scheduled_date ?? '').localeCompare(a.scheduled_date ?? ''),
    )
    .slice(0, limit);
}

/** Items whose title contains the folded query; all of them when the query is empty. */
export function matchByTitle<T extends { title: string }>(items: T[], foldedQuery: string): T[] {
  return foldedQuery ? items.filter((a) => fold(a.title).includes(foldedQuery)) : items;
}

/** The day to jump to when a date is the only thing recognised in the query ("friday", "3.12", "yarın"). */
export function jumpDate(parsed: ParsedTask | null): string | null {
  return parsed?.date && parsed.tokens.length === 1 && parsed.tokens[0].kind === 'date' ? parsed.date : null;
}

/** The group name to show above item `i`, or null when it continues the previous item's group. */
export function groupHeaderAt(items: Pick<PaletteItem, 'group'>[], i: number): PaletteGroup | null {
  const group = items[i].group;
  return i === 0 || items[i - 1].group !== group ? group : null;
}
