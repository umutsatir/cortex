import { describe, expect, it } from 'vitest';
import { describeRecurrence, encodeRule, nextOccurrence, parseRule, type RepeatRule } from './recurrence';

describe('nextOccurrence', () => {
  it('moves forward one step from today', () => {
    expect(nextOccurrence('daily', '2026-11-26', '2026-11-26')).toBe('2026-11-27');
    expect(nextOccurrence('weekly', '2026-11-26', '2026-11-26')).toBe('2026-12-03');
  });
  it('skips weekends for weekdays', () => {
    expect(nextOccurrence('weekdays', '2026-11-27', '2026-11-27')).toBe('2026-11-30'); // Fri → Mon
  });
  it('never lands in the past', () => {
    expect(nextOccurrence('daily', '2026-11-20', '2026-11-26')).toBe('2026-11-26');
    expect(nextOccurrence('weekly', '2026-11-02', '2026-11-26')).toBe('2026-11-30');
    expect(nextOccurrence('day:3', '2026-11-01', '2026-11-26')).toBe('2026-11-28');
  });
  it('every N days and weeks', () => {
    expect(nextOccurrence('day:3', '2026-11-26', '2026-11-26')).toBe('2026-11-29');
    expect(nextOccurrence('week:2', '2026-11-26', '2026-11-26')).toBe('2026-12-10');
  });
  it('weekly on several days, also every other week', () => {
    // Mon, Wed, Fri: Thu → Fri → Mon
    expect(nextOccurrence('week:1:1,3,5', '2026-11-26', '2026-11-26')).toBe('2026-11-27');
    expect(nextOccurrence('week:1:1,3,5', '2026-11-27', '2026-11-27')).toBe('2026-11-30');
    // Every 2 weeks on Mon and Thu: Thu 26 → Mon 7 Dec (skips the week of 30 Nov)
    expect(nextOccurrence('week:2:1,4', '2026-11-26', '2026-11-26')).toBe('2026-12-07');
    expect(nextOccurrence('week:2:1,4', '2026-12-07', '2026-12-07')).toBe('2026-12-10');
    // Sunday ends the week that started on Monday.
    expect(nextOccurrence('week:2:1,0', '2026-11-23', '2026-11-23')).toBe('2026-11-29');
  });
  it('monthly keeps its day, shortened in short months', () => {
    expect(nextOccurrence('month:1:31', '2027-01-31', '2027-01-31')).toBe('2027-02-28');
    expect(nextOccurrence('month:1:31', '2027-02-28', '2027-02-28')).toBe('2027-03-31');
    expect(nextOccurrence('month:3:15', '2026-11-15', '2026-11-15')).toBe('2027-02-15');
  });
  it('yearly', () => {
    expect(nextOccurrence('year:1', '2026-11-26', '2026-11-26')).toBe('2027-11-26');
  });
  it('is null for rules it can’t read', () => {
    expect(nextOccurrence('hour:1' as never, '2026-11-26', '2026-11-26')).toBeNull();
    expect(nextOccurrence('week:1:9', '2026-11-26', '2026-11-26')).toBeNull();
  });
});

describe('rules', () => {
  it.each<[RepeatRule, string]>([
    [{ unit: 'day', every: 1 }, 'daily'],
    [{ unit: 'week', every: 1, days: [] }, 'weekly'],
    [{ unit: 'weekdays' }, 'weekdays'],
    [{ unit: 'day', every: 3 }, 'day:3'],
    [{ unit: 'week', every: 2, days: [1, 5] }, 'week:2:1,5'],
    [{ unit: 'month', every: 1, day: 31 }, 'month:1:31'],
    [{ unit: 'year', every: 2 }, 'year:2'],
  ])('%o is stored as %s and read back', (rule, stored) => {
    expect(encodeRule(rule)).toBe(stored);
    expect(parseRule(stored)).toEqual(rule);
  });

  it('rejects broken rules', () => {
    for (const r of ['day:0', 'day:x', 'week:1:7', 'month:1', 'month:1:32', 'year:100', 'fortnightly']) {
      expect(parseRule(r)).toBeNull();
    }
  });

  it('describes rules in both languages', () => {
    expect(describeRecurrence('week:2:5,1', 'en')).toBe('Every 2 weeks: Mon, Fri');
    expect(describeRecurrence('week:1:0,1', 'tr')).toBe('Her hafta: Pzt, Paz');
    expect(describeRecurrence('month:1:15', 'tr')).toBe('Her ay');
    expect(describeRecurrence('day:3', 'tr')).toBe('3 günde bir');
    expect(describeRecurrence('weekly', 'en')).toBe('Every week');
    expect(describeRecurrence('hour:1' as never, 'en')).toBe('Repeats');
  });
});
