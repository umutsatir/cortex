// Where things sit in the timebox panel: block columns, drop preview length, the now line.
import { isSameDay, parseISO } from 'date-fns';
import type { Task } from '../types';
import type { DayEvent } from './calendarEvents';
import { TIMEBOX_W } from './layout';
import { END_HOUR, HOUR_PX, LABEL_W, START_HOUR, layoutColumns, timeToMinutes, type Placed } from './time';

const BLOCK_GAP = 4;

export type TimeboxItem<E extends DayEvent = DayEvent> = { kind: 'task'; task: Task } | { kind: 'event'; event: E };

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
      .map((event) => ({
        item: { kind: 'event' as const, event },
        start: Math.max(event.startMin, gridStart),
        end: event.endMin,
      })),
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

/** How far above the now line the grid stops when it opens scrolled to the current time. */
const NOW_SCROLL_MARGIN = 120;

/** Where the grid for `date` opens: just above the now line, or null when there's none to show. */
export function nowScrollTop(date: string, now: Date): number | null {
  const line = nowLine(date, now);
  return line ? Math.max(0, line.offset - NOW_SCROLL_MARGIN) : null;
}

/** A task block's fixed parts: 1px border and 6px padding, top and bottom. */
const BLOCK_CHROME_PX = 14;
const TITLE_LINE_PX = 18;
/** The time row under the title: its 18px line plus the 2px gap and 2px margin above it. */
const META_ROW_PX = 22;

/**
 * What fits in a task block of `heightPx`: the time row only when it fits whole under at
 * least one title line, and as many title lines as are left (the rest is clamped with "…").
 */
export function blockTextLayout(heightPx: number): { titleLines: number; showMeta: boolean } {
  const showMeta = heightPx >= BLOCK_CHROME_PX + TITLE_LINE_PX + META_ROW_PX;
  const room = heightPx - BLOCK_CHROME_PX - (showMeta ? META_ROW_PX : 0);
  return { titleLines: Math.max(1, Math.floor(room / TITLE_LINE_PX)), showMeta };
}
