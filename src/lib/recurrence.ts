// Repeat rules of tasks. Stored as short strings in `tasks.recurrence`: the three rules of
// earlier versions keep their names ('daily', 'weekdays', 'weekly'); others are
// `unit:every[:extra]`, e.g. 'day:3', 'week:2:1,3,5' (Mon, Wed, Fri), 'month:1:31', 'year:1'.
import { addDays, addMonths, addYears, differenceInCalendarWeeks, format, getDaysInMonth, parseISO } from 'date-fns';
import { enUS, tr } from 'date-fns/locale';
import type { Recurrence, Task } from '../types';
import { toYmd } from './date';
import { translate } from '../i18n';
import type { Lang } from '../store/generalStore';

export type RepeatRule =
  | { unit: 'weekdays' }
  | { unit: 'day'; every: number }
  /** `days`: weekdays (0 = Sunday) it falls on; empty = the weekday of the date it's on. */
  | { unit: 'week'; every: number; days: number[] }
  /** `day`: day of the month, kept so Jan 31 → Feb 28 → Mar 31. */
  | { unit: 'month'; every: number; day: number }
  | { unit: 'year'; every: number };

export const MAX_EVERY = 99;

const count = (s: string | undefined) => {
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= MAX_EVERY ? n : null;
};

/** The rule a stored string means; null for anything unknown (written by a newer version). */
export function parseRule(r: Recurrence | string | null): RepeatRule | null {
  if (!r) return null;
  if (r === 'daily') return { unit: 'day', every: 1 };
  if (r === 'weekdays') return { unit: 'weekdays' };
  if (r === 'weekly') return { unit: 'week', every: 1, days: [] };
  const [unit, everyStr, extra] = r.split(':');
  const every = count(everyStr);
  if (!every) return null;
  if (unit === 'day') return { unit, every };
  if (unit === 'year') return { unit, every };
  if (unit === 'week') {
    const days = extra ? extra.split(',').map(Number) : [];
    if (days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return null;
    return { unit, every, days: [...new Set(days)].sort() };
  }
  if (unit === 'month') {
    const day = Number(extra);
    return Number.isInteger(day) && day >= 1 && day <= 31 ? { unit, every, day } : null;
  }
  return null;
}

/** The stored string of `rule`; the old names where they fit, so old versions still read them. */
export function encodeRule(rule: RepeatRule): Recurrence {
  switch (rule.unit) {
    case 'weekdays':
      return 'weekdays';
    case 'day':
      return rule.every === 1 ? 'daily' : `day:${rule.every}`;
    case 'week':
      if (rule.days.length === 0) return rule.every === 1 ? 'weekly' : `week:${rule.every}`;
      return `week:${rule.every}:${[...rule.days].sort().join(',')}`;
    case 'month':
      return `month:${rule.every}:${rule.day}`;
    case 'year':
      return `year:${rule.every}`;
  }
}

/** The occurrence after `d`. Weekly rules with days count weeks from Monday. */
function step(rule: RepeatRule, d: Date): Date {
  switch (rule.unit) {
    case 'weekdays': {
      let next = addDays(d, 1);
      while (next.getDay() === 0 || next.getDay() === 6) next = addDays(next, 1);
      return next;
    }
    case 'day':
      return addDays(d, rule.every);
    case 'week': {
      if (rule.days.length === 0) return addDays(d, 7 * rule.every);
      let next = addDays(d, 1);
      // `d` is in a week the rule is on; later weeks count from it.
      while (
        !rule.days.includes(next.getDay()) ||
        differenceInCalendarWeeks(next, d, { weekStartsOn: 1 }) % rule.every !== 0
      ) {
        next = addDays(next, 1);
      }
      return next;
    }
    case 'month': {
      const month = addMonths(new Date(d.getFullYear(), d.getMonth(), 1), rule.every);
      return new Date(month.getFullYear(), month.getMonth(), Math.min(rule.day, getDaysInMonth(month)));
    }
    case 'year':
      return addYears(d, rule.every);
  }
}

/**
 * The date of the next occurrence after `base` (`YYYY-MM-DD`) that is not in the past:
 * completing today's daily task gives tomorrow, completing an overdue one gives today.
 * Null when the rule can't be read, or when the next one would fall after `until` (the
 * task's due date: it ends the series).
 */
export function nextOccurrence(
  rule: Recurrence | string,
  base: string,
  today: string,
  until: string | null = null,
): string | null {
  const parsed = parseRule(rule);
  if (!parsed) return null;
  let d = step(parsed, parseISO(base));
  while (toYmd(d) < today) d = step(parsed, d);
  const next = toYmd(d);
  return until && next > until ? null : next;
}

/** Steps to look ahead before giving up (a daily task about a year out). */
const LOOKAHEAD = 400;

/**
 * Whether the open repeating `task` comes back on `date`, after its own day: the dates its
 * next occurrences will get, one after another, as each is completed on its day.
 */
export function repeatsOn(task: Task, date: string, today: string): boolean {
  if (task.is_completed || !task.scheduled_date || date <= task.scheduled_date) return false;
  // The due date ends the series.
  if (task.due_date && date > task.due_date) return false;
  const rule = parseRule(task.recurrence);
  if (!rule) return false;
  // The first one as `nextOccurrence` gives it: never before today.
  let d = step(rule, parseISO(task.scheduled_date));
  while (toYmd(d) < today) d = step(rule, d);
  for (let i = 0; i < LOOKAHEAD; i++) {
    const ymd = toYmd(d);
    if (ymd >= date) return ymd === date;
    d = step(rule, d);
  }
  return false;
}

/** The open repeating tasks that come back on `date` (shown faded on calendars, not stored). */
export const repeatsOnDay = (tasks: Task[], date: string, today: string) =>
  tasks.filter((t) => t.recurrence && repeatsOn(t, date, today));

/** Short weekday names in the order the week starts, e.g. Mon … Sun. */
export function weekdayName(day: number, lang: Lang): string {
  // 2026-11-01 is a Sunday.
  return format(new Date(2026, 10, 1 + day), 'EEE', { locale: lang === 'tr' ? tr : enUS });
}

const UNIT_LABEL = {
  day: ['Every day', 'Every {n} days'],
  week: ['Every week', 'Every {n} weeks'],
  month: ['Every month', 'Every {n} months'],
  year: ['Every year', 'Every {n} years'],
} as const;

/** How the rule reads in the UI: "Every 2 weeks: Mon, Thu". */
export function describeRule(rule: RepeatRule, lang: Lang): string {
  if (rule.unit === 'weekdays') return translate('Weekdays', lang);
  const [one, many] = UNIT_LABEL[rule.unit];
  const text = rule.every === 1 ? translate(one, lang) : translate(many, lang).replace('{n}', String(rule.every));
  if (rule.unit !== 'week' || rule.days.length === 0) return text;
  // Monday first, Sunday last.
  const days = [...rule.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return `${text}: ${days.map((d) => weekdayName(d, lang)).join(', ')}`;
}

/** `describeRule` for a stored string; unknown rules read as plain "Repeats". */
export const describeRecurrence = (r: Recurrence, lang: Lang) => {
  const rule = parseRule(r);
  return rule ? describeRule(rule, lang) : translate('Repeats', lang);
};
