// Google Calendar commands. Sign-in runs in the browser; tokens live in the native secret store.
import { invoke } from '@tauri-apps/api/core';
import type { ConnectResult, EventsResult, RawCalendar, TimeRange } from './types';

export const isGoogleConfigured = () => invoke<boolean>('google_is_configured');

export const connectGoogle = () => invoke<ConnectResult>('google_connect');

export const cancelGoogleConnect = () => invoke('google_cancel_connect');

/** Revokes the token and removes it from the secret store. */
export const disconnectGoogle = (accountId: string) => invoke('google_disconnect', { accountId });

export const listGoogleCalendars = (accountId: string) =>
  invoke<RawCalendar[]>('google_list_calendars', { accountId });

export const getGoogleEvents = (accountId: string, calendarIds: string[], range: TimeRange) =>
  invoke<EventsResult>('google_get_events', { accountId, calendarIds, ...range });
