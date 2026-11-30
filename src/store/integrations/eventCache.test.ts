import { describe, expect, it } from 'vitest';
import { CACHE_TTL_MS, isFresh, monthKey, recentMonths, withoutAccount } from './eventCache';

const entry = (at = 0) => ({ at, events: [] });

describe('event cache', () => {
  it('keys a month by account and year-month', () => {
    expect(monthKey('google:a@b.c', '2026-11')).toBe('google:a@b.c|2026-11');
  });

  it('is fresh only within the TTL', () => {
    expect(isFresh(undefined, 1000)).toBe(false);
    expect(isFresh(entry(1000), 1000)).toBe(true);
    expect(isFresh(entry(1000), 1000 + CACHE_TTL_MS - 1)).toBe(true);
    expect(isFresh(entry(1000), 1000 + CACHE_TTL_MS)).toBe(false);
  });

  it('drops every month of one account, and only that account', () => {
    const months = {
      'apple:a|2026-10': entry(),
      'apple:a|2026-11': entry(),
      'apple:ab|2026-11': entry(),
      'google:a|2026-11': entry(),
    };
    expect(Object.keys(withoutAccount(months, 'apple:a'))).toEqual(['apple:ab|2026-11', 'google:a|2026-11']);
  });

  it('keeps last month to two months ahead', () => {
    const months = Object.fromEntries(
      ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'].map((m) => [`apple:a|${m}`, entry()]),
    );
    const kept = recentMonths(months, new Date(2026, 10, 26));
    expect(Object.keys(kept)).toEqual(['apple:a|2026-10', 'apple:a|2026-11', 'apple:a|2026-12', 'apple:a|2027-01']);
  });
});
