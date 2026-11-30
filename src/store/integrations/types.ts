import type { CalEvent } from '../../lib/calendarEvents';

export type Provider = 'apple' | 'google';

export interface Calendar {
  id: string;
  name: string;
  color: string;
  enabled: boolean;
}

export interface CalendarAccount {
  id: string;            // "apple:<email>" | "google:<email>" — also the secret store key
  provider: Provider;
  label: string;         // email
  status: 'ok' | 'needs_reauth' | 'error';
  error: string | null;
  calendars: Calendar[];
}

export interface MonthEntry {
  at: number;            // fetch time (ms)
  events: CalEvent[];
}

/** A calendar as the Rust side lists it. */
export interface RawCalendar { id: string; name: string; color: string; selected?: boolean }

export interface EventsResult { events: CalEvent[]; errors: string[] }

export interface ConnectResult {
  accountId: string;
  label: string;
  calendars: RawCalendar[];
}

/** The range to fetch, as `monthBounds` returns it. */
export interface TimeRange { timeMin: string; timeMax: string }
