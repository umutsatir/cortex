// The weekly review: when it's due (the week's last day, in the evening) and the numbers it shows.
import { addDays, parseISO, startOfWeek } from 'date-fns';
import { toYmd } from './date';
import { timeToMinutes } from './time';
import { doneDay } from './stats';
import type { Task } from '../types';

export type WeekStartsOn = 0 | 1;

/** A review missed while Cortex was closed still opens if it's at most this old. */
const CATCH_UP_MS = 48 * 60 * 60 * 1000;
const TOP_LABELS = 5;

/** First day of the week `date` falls in, as yyyy-MM-dd. */
export function weekOf(date: Date, weekStartsOn: WeekStartsOn): string {
  return toYmd(startOfWeek(date, { weekStartsOn }));
}

/** The seven days of the week starting on `weekStart`. */
export function weekDays(weekStart: string): string[] {
  return Array.from({ length: 7 }, (_, i) => toYmd(addDays(parseISO(weekStart), i)));
}

export function shiftWeek(weekStart: string, weeks: number): string {
  return toYmd(addDays(parseISO(weekStart), weeks * 7));
}

/** The latest review time at or before `now`: the last day of a week at `hour`:00. */
export function lastReviewMoment(now: Date, weekStartsOn: WeekStartsOn, hour: number): Date {
  const moment = addDays(startOfWeek(now, { weekStartsOn }), 6);
  moment.setHours(hour, 0, 0, 0);
  if (moment <= now) return moment;
  const previous = addDays(moment, -7);
  previous.setHours(hour, 0, 0, 0); // addDays keeps the wall time, but be explicit across DST
  return previous;
}

/**
 * The week whose review should open now, or null: its time has come, it wasn't shown yet,
 * and it isn't older than the catch-up window (Monday morning still gets Sunday's review).
 */
export function dueReviewWeek(
  now: Date,
  weekStartsOn: WeekStartsOn,
  hour: number,
  lastShown: string | null,
): string | null {
  const moment = lastReviewMoment(now, weekStartsOn, hour);
  if (now.getTime() - moment.getTime() > CATCH_UP_MS) return null;
  const week = weekOf(moment, weekStartsOn);
  return week === lastShown ? null : week;
}

/** Minutes a task's timebox spans, 0 without one. */
function blockMinutes(task: Task): number {
  if (!task.timebox_start || !task.timebox_end) return 0;
  return Math.max(0, timeToMinutes(task.timebox_end) - timeToMinutes(task.timebox_start));
}

export interface WeeklyReview {
  days: { date: string; planned: number; done: number }[];
  planned: number;
  done: number;
  /** Timeboxed minutes of the tasks finished this week. */
  focusMinutes: number;
  bestDay: { date: string; done: number } | null;
  /** Finished tasks per label (null = no label), most first. */
  byLabel: { label: string | null; done: number }[];
  /** Unfinished tasks planned for this week, by day. */
  open: Task[];
  next: { days: { date: string; planned: number }[]; deadlines: Task[] };
}

export function computeWeeklyReview(tasks: Task[], weekStart: string): WeeklyReview {
  const dates = weekDays(weekStart);
  const inWeek = new Set(dates);
  const finished = tasks.filter((x) => inWeek.has(doneDay(x) ?? ''));

  const days = dates.map((date) => ({
    date,
    planned: tasks.filter((x) => x.scheduled_date === date).length,
    done: finished.filter((x) => doneDay(x) === date).length,
  }));
  const best = days.reduce<(typeof days)[number] | null>((b, d) => (d.done > (b?.done ?? 0) ? d : b), null);

  const labelCounts = new Map<string | null, number>();
  for (const x of finished) labelCounts.set(x.label, (labelCounts.get(x.label) ?? 0) + 1);
  const byLabel = [...labelCounts]
    .map(([label, done]) => ({ label, done }))
    .sort((a, b) => b.done - a.done)
    .slice(0, TOP_LABELS);

  const open = tasks
    .filter((x) => !x.is_completed && x.scheduled_date !== null && inWeek.has(x.scheduled_date))
    .sort((a, b) => a.scheduled_date!.localeCompare(b.scheduled_date!));

  const nextDates = weekDays(shiftWeek(weekStart, 1));
  const inNext = new Set(nextDates);
  return {
    days,
    planned: days.reduce((n, d) => n + d.planned, 0),
    done: finished.length,
    focusMinutes: finished.reduce((m, x) => m + blockMinutes(x), 0),
    bestDay: best ? { date: best.date, done: best.done } : null,
    byLabel,
    open,
    next: {
      days: nextDates.map((date) => ({
        date,
        planned: tasks.filter((x) => !x.is_completed && x.scheduled_date === date).length,
      })),
      deadlines: tasks
        .filter((x) => !x.is_completed && x.due_date !== null && inNext.has(x.due_date))
        .sort((a, b) => a.due_date!.localeCompare(b.due_date!)),
    },
  };
}
