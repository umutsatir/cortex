// Pure helpers for calendar accounts: calendar lists, colours and error states.
import type { Calendar, CalendarAccount, RawCalendar } from './types';

const PALETTE = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'];
/** Rust prefixes errors that need a new sign-in with this. */
const AUTH_PREFIX = 'AUTH:';

/** A command error as text for the UI, without "Error:" or the auth marker. */
export const errText = (e: unknown) =>
  String(e)
    .replace(/^Error:\s*/, '')
    .replace(AUTH_PREFIX, '')
    .trim();

/** The account status a failed command leads to. */
export function failureStatus(e: unknown): Pick<CalendarAccount, 'status' | 'error'> {
  return String(e).includes(AUTH_PREFIX)
    ? { status: 'needs_reauth', error: errText(e) }
    : { status: 'error', error: errText(e) };
}

/** Maps listed calendars, keeping the colour and on/off of ones seen before. */
export function toCalendars(
  raw: RawCalendar[],
  previous: Calendar[] = [],
  defaultEnabled: (c: RawCalendar) => boolean = () => true,
): Calendar[] {
  return raw.map((c, i) => {
    const prev = previous.find((p) => p.id === c.id);
    return {
      id: c.id,
      name: c.name,
      color: prev?.color ?? (c.color || PALETTE[i % PALETTE.length]),
      enabled: prev?.enabled ?? defaultEnabled(c),
    };
  });
}
