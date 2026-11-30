// One entry point per operation, picking the provider's command from the account.
import { forgetApple, getAppleEvents, listAppleCalendars } from './apple';
import { disconnectGoogle, getGoogleEvents, listGoogleCalendars } from './google';
import type { CalendarAccount, EventsResult, RawCalendar, TimeRange } from './types';

export const fetchEvents = (
  account: CalendarAccount,
  calendarIds: string[],
  range: TimeRange,
): Promise<EventsResult> =>
  account.provider === 'apple'
    ? getAppleEvents(account.id, account.label, calendarIds, range)
    : getGoogleEvents(account.id, calendarIds, range);

export const listCalendars = (account: CalendarAccount): Promise<RawCalendar[]> =>
  account.provider === 'apple' ? listAppleCalendars(account.id, account.label) : listGoogleCalendars(account.id);

/** Drops the account's stored credentials (and revokes Google's token). */
export const removeCredentials = (account: CalendarAccount): Promise<unknown> =>
  account.provider === 'google' ? disconnectGoogle(account.id) : forgetApple(account.id);
