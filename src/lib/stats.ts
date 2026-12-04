// Numbers for the stats dialog: the last 7 days, today, streak and estimate accuracy.
import { addDays, parseISO } from 'date-fns';
import { timeToMinutes } from './time';
import { toYmd } from './date';
import type { Task } from '../types';

const DAYS = 7;

/** Local date a task counts for: the day it was completed, else the day it was planned. */
export function doneDay(task: Task): string | null {
  if (!task.is_completed) return null;
  return task.completed_at ? toYmd(new Date(task.completed_at)) : task.scheduled_date;
}

export function computeStats(tasks: Task[], today: string) {
  const days = Array.from({ length: DAYS }, (_, i) => toYmd(addDays(parseISO(today), i - (DAYS - 1))));
  const perDay = days.map((d) => ({
    date: d,
    planned: tasks.filter((x) => x.scheduled_date === d).length,
    done: tasks.filter((x) => doneDay(x) === d).length,
  }));

  const todays = tasks.filter((x) => x.scheduled_date === today);
  const timeboxed = todays.reduce(
    (m, x) =>
      x.timebox_start && x.timebox_end ? m + timeToMinutes(x.timebox_end) - timeToMinutes(x.timebox_start) : m,
    0,
  );
  const estimated = todays.reduce((m, x) => m + (x.estimated_minutes ?? 0), 0);

  // Consecutive days with at least one completed task, ending today (or yesterday if today is still empty).
  const doneDays = new Set(tasks.map(doneDay).filter(Boolean) as string[]);
  let streak = 0;
  let cursor = parseISO(today);
  if (!doneDays.has(today)) cursor = addDays(cursor, -1);
  while (doneDays.has(toYmd(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  // Estimate accuracy: for timeboxed tasks finished on their day, time from block start to
  // completion against the estimate (or the block length).
  const ratios: number[] = [];
  for (const x of tasks) {
    if (!x.is_completed || !x.completed_at || !x.timebox_start || !x.timebox_end || !x.scheduled_date) continue;
    if (!days.includes(x.scheduled_date)) continue;
    const start = new Date(`${x.scheduled_date}T${x.timebox_start}:00`);
    const took = (new Date(x.completed_at).getTime() - start.getTime()) / 60000;
    const planned = x.estimated_minutes ?? timeToMinutes(x.timebox_end) - timeToMinutes(x.timebox_start);
    if (took >= 5 && took <= 8 * 60 && planned > 0) ratios.push(took / planned);
  }
  ratios.sort((a, b) => a - b);
  const accuracy = ratios.length >= 3 ? ratios[Math.floor(ratios.length / 2)] : null;

  const week = perDay.reduce((a, d) => ({ planned: a.planned + d.planned, done: a.done + d.done }), {
    planned: 0,
    done: 0,
  });
  return {
    perDay,
    today: { planned: todays.length, done: todays.filter((x) => x.is_completed).length, timeboxed, estimated },
    week,
    streak,
    accuracy,
    accuracySamples: ratios.length,
  };
}
