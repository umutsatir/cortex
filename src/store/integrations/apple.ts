// iCloud (CalDAV) commands. The app-specific password lives in the native secret store.
import { invoke } from '@tauri-apps/api/core';
import type { ConnectResult, EventsResult, RawCalendar, TimeRange } from './types';

export const appleAccountId = (email: string) => `apple:${email.trim().toLowerCase()}`;

export const connectApple = (email: string, password: string) =>
  invoke<ConnectResult>('caldav_connect', { email, password });

export const listAppleCalendars = (accountId: string, email: string) =>
  invoke<RawCalendar[]>('caldav_list_calendars', { accountId, email });

export const getAppleEvents = (accountId: string, email: string, calendarIds: string[], range: TimeRange) =>
  invoke<EventsResult>('caldav_get_events', { accountId, email, calendarIds, ...range });

/** Removes the account's password from the secret store. */
export const forgetApple = (accountId: string) => invoke('integration_forget', { accountId });

/** Moves a password found in pre-0.2.1 localStorage into the secret store. */
export const migrateAppleSecret = (email: string, password: string) =>
  invoke('caldav_migrate_secret', { email, password });
