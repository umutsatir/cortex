// What the macOS menu bar item and timebox reminders track: today's timed blocks.
import { eventsForDay, type CalEvent } from './calendarEvents';
import { minutesToTime, timeToMinutes } from './time';
import { translate } from '../i18n';
import type { Task } from '../types';

export interface Block {
  key: string;
  title: string;
  start: number;
  end: number;
  kind: 'task' | 'event';
}

/** The parts of a calendar account the blocks need (matches the integration store's accounts). */
interface CalendarSource {
  id: string;
  calendars: { id: string; enabled: boolean }[];
}

/** Today's timed blocks: open timeboxed tasks and enabled calendar events, by start time. */
export function todaysBlocks(
  tasks: readonly Task[],
  accounts: readonly CalendarSource[],
  months: Record<string, { events: CalEvent[] } | undefined>,
  today: string,
): Block[] {
  const taskBlocks: Block[] = tasks
    .filter((x) => x.scheduled_date === today && x.timebox_start && x.timebox_end && !x.is_completed)
    .map((x) => ({
      key: `t|${x.id}|${x.timebox_start}`,
      title: x.title,
      start: timeToMinutes(x.timebox_start!),
      end: timeToMinutes(x.timebox_end!),
      kind: 'task',
    }));

  const enabled = new Set(accounts.flatMap((a) => a.calendars.filter((c) => c.enabled).map((c) => `${a.id}|${c.id}`)));
  const events: Block[] = eventsForDay(
    accounts.map((a) => ({ accountId: a.id, events: months[`${a.id}|${today.slice(0, 7)}`]?.events ?? [] })),
    today,
  )
    .filter((e) => !e.allDay && !e.continuesBefore && enabled.has(`${e.accountId}|${e.calendarId}`))
    .map((e) => ({ key: `e|${e.key}|${e.startMin}`, title: e.title, start: e.startMin, end: e.endMin, kind: 'event' }));

  return [...taskBlocks, ...events].sort((a, b) => a.start - b.start);
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** "Title · 12m left" for the block in progress, else "14:00 Title" for the next one today. */
export function menuBarTitle(blocks: Block[], nowMin: number, lang: 'en' | 'tr'): string | null {
  const current = blocks.find((b) => b.start <= nowMin && nowMin < b.end);
  if (current) {
    const left = current.end - nowMin;
    const leftText = left >= 60 ? `${Math.floor(left / 60)}h ${left % 60}m` : `${left}m`;
    return `${clip(current.title || translate('(No title)', lang), 28)} · ${leftText} ${translate('left', lang)}`;
  }
  const next = blocks.find((b) => b.start > nowMin);
  if (!next) return null;
  return `${minutesToTime(next.start)} ${clip(next.title || translate('(No title)', lang), 28)}`;
}
