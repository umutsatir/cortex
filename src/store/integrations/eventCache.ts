// The per-account, per-month event cache: keys, freshness and pruning.
import { format } from 'date-fns';
import { shiftMonth } from '../../lib/calendarEvents';
import type { MonthEntry } from './types';

export type MonthCache = Record<string, MonthEntry>;

export const CACHE_TTL_MS = 10 * 60 * 1000;

export const monthKey = (accountId: string, yearMonth: string) => `${accountId}|${yearMonth}`;

export const isFresh = (entry: MonthEntry | undefined, now: number) =>
  !!entry && now - entry.at < CACHE_TTL_MS;

/** The cache without any month of `accountId`. */
export const withoutAccount = (months: MonthCache, accountId: string): MonthCache =>
  Object.fromEntries(Object.entries(months).filter(([k]) => !k.startsWith(accountId + '|')));

/** Only months near `now` (last month to two ahead), so localStorage doesn't grow forever. */
export function recentMonths(months: MonthCache, now: Date): MonthCache {
  const current = format(now, 'yyyy-MM');
  const keep = new Set([-1, 0, 1, 2].map((d) => shiftMonth(current, d)));
  return Object.fromEntries(Object.entries(months).filter(([k]) => keep.has(k.split('|')[1])));
}
