// Where things sit in the timebox panel: block columns, drop preview length, the now line.
import { isSameDay, parseISO } from 'date-fns';
import type { Task } from '../types';
import type { DayEvent } from './calendarEvents';
import { END_HOUR, HOUR_PX, LABEL_W, START_HOUR, layoutColumns, timeToMinutes, type Placed } from './time';

/** Width of the timebox panel (its `w-[300px]`). */
export const TIMEBOX_W = 300;
const BLOCK_GAP = 4;

export type TimeboxItem<E extends DayEvent = DayEvent> =
  | { kind: 'task'; task: Task }
  | { kind: 'event'; event: E };

/**
 * Timeboxed tasks and timed events of one day, placed in columns. Tasks and events share
 * the column layout so they never cover each other; events that start before the grid
 * are clipped to its first hour.
 */
export function layoutTimebox<E extends DayEvent>(tasks: Task[], events: E[]): Placed<TimeboxItem<E>>[] {
  const gridStart = START_HOUR * 60;
  return layoutColumns<TimeboxItem<E>>([
    ...tasks.map((task) => ({
      item: { kind: 'task' as const, task },
      start: timeToMinutes(task.timebox_start!),
      end: timeToMinutes(task.timebox_end!),
    })),
    ...events
      .filter((e) => !e.allDay && e.endMin > gridStart)
      .map((event) => ({ item: { kind: 'event' as const, event }, start: Math.max(event.startMin, gridStart), end: event.endMin })),
  ]);
}

/** Horizontal pixel position of a placed block inside the grid. */
export function blockBox(col: number, totalCols: number): { left: number; width: number } {
  const blockAreaW = TIMEBOX_W - LABEL_W - 8;
  const colW = Math.floor(blockAreaW / totalCols);
  return { left: LABEL_W + 4 + col * colW, width: colW - BLOCK_GAP };
}

/** Minutes the drop preview covers: the block's current length, else the estimate, else an hour. */
export function previewMinutes(task: Task | undefined): number {
  let durationMin = 60;
  if (task?.timebox_start && task?.timebox_end) {
    durationMin = timeToMinutes(task.timebox_end) - timeToMinutes(task.timebox_start);
  } else if (task?.estimated_minutes) {
    durationMin = task.estimated_minutes;
  }
  return Math.max(15, durationMin);
}

/**
 * The now line for `date` ("yyyy-MM-dd") at `now`: its pixel offset in the grid and the
 * minute of day it shows. Null on other days and outside the grid's hours.
 */
export function nowLine(date: string, now: Date): { offset: number; minutes: number } | null {
  if (!isSameDay(parseISO(date), now)) return null;
  const offset = ((now.getHours() * 60 + now.getMinutes() - START_HOUR * 60) / 60) * HOUR_PX;
  const max = (END_HOUR - START_HOUR) * HOUR_PX;
  if (offset < 0 || offset > max) return null;
  return { offset, minutes: Math.round((offset / HOUR_PX) * 60) + START_HOUR * 60 };
}
