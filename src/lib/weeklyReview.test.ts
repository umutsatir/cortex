import { describe, expect, it } from 'vitest';
import { computeWeeklyReview, dueReviewWeek, lastReviewMoment, shiftWeek, weekDays, weekOf } from './weeklyReview';
import { makeTask } from '../test/stores';

// 30 Nov 2026 is a Monday, 6 Dec a Sunday.
const at = (s: string) => new Date(s);

describe('week helpers', () => {
  it('finds the week start for either first weekday', () => {
    expect(weekOf(at('2026-12-02T10:00'), 1)).toBe('2026-11-30');
    expect(weekOf(at('2026-12-02T10:00'), 0)).toBe('2026-11-29');
    expect(weekOf(at('2026-12-06T22:00'), 1)).toBe('2026-11-30');
  });

  it('lists the days and moves by whole weeks', () => {
    expect(weekDays('2026-11-30')).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(shiftWeek('2026-11-30', 1)).toBe('2026-12-07');
    expect(shiftWeek('2026-11-30', -1)).toBe('2026-11-23');
  });
});

describe('when the review is due', () => {
  it('is the last day of the week at the chosen hour', () => {
    expect(lastReviewMoment(at('2026-12-06T19:30'), 1, 19)).toEqual(at('2026-12-06T19:00'));
    // Before Sunday 19:00 the latest one was a week earlier.
    expect(lastReviewMoment(at('2026-12-06T18:59'), 1, 19)).toEqual(at('2026-11-29T19:00'));
    // Weeks starting Sunday end on Saturday.
    expect(lastReviewMoment(at('2026-12-05T20:00'), 0, 19)).toEqual(at('2026-12-05T19:00'));
  });

  it('opens once per week, from the review time on', () => {
    expect(dueReviewWeek(at('2026-12-06T18:00'), 1, 19, null)).toBeNull(); // last week's is too old
    expect(dueReviewWeek(at('2026-12-06T19:00'), 1, 19, null)).toBe('2026-11-30');
    expect(dueReviewWeek(at('2026-12-06T21:00'), 1, 19, '2026-11-30')).toBeNull();
    expect(dueReviewWeek(at('2026-12-13T19:05'), 1, 19, '2026-11-30')).toBe('2026-12-07');
  });

  it('still opens the next morning when Cortex was closed on Sunday evening, not days later', () => {
    expect(dueReviewWeek(at('2026-12-07T09:00'), 1, 19, '2026-11-23')).toBe('2026-11-30');
    expect(dueReviewWeek(at('2026-12-09T09:00'), 1, 19, '2026-11-23')).toBeNull();
  });

  it('keeps the wall-clock hour across a DST change', () => {
    // Berlin leaves summer time on 25 Oct 2026, a Sunday.
    expect(lastReviewMoment(at('2026-10-25T20:00'), 1, 19)).toEqual(at('2026-10-25T19:00'));
  });
});

describe('computeWeeklyReview', () => {
  const WEEK = '2026-11-30';

  it('counts planned and done per day, the focus time and the best day', () => {
    const r = computeWeeklyReview(
      [
        makeTask({ scheduled_date: '2026-11-30' }),
        makeTask({
          scheduled_date: '2026-11-30',
          is_completed: true,
          completed_at: '2026-11-30T10:00:00.000Z',
          timebox_start: '09:00',
          timebox_end: '10:30',
        }),
        makeTask({ scheduled_date: '2026-12-02', is_completed: true, completed_at: '2026-12-02T10:00:00.000Z' }),
        makeTask({ scheduled_date: '2026-12-02', is_completed: true, completed_at: '2026-12-02T12:00:00.000Z' }),
        // Planned last week, finished this week: counts as done this week.
        makeTask({ scheduled_date: '2026-11-27', is_completed: true, completed_at: '2026-12-01T09:00:00.000Z' }),
        makeTask({ scheduled_date: '2026-12-07' }), // next week
      ],
      WEEK,
    );
    expect(r.days.map((d) => [d.planned, d.done])).toEqual([
      [2, 1],
      [0, 1],
      [2, 2],
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ]);
    expect([r.planned, r.done, r.focusMinutes]).toEqual([4, 4, 90]);
    expect(r.bestDay).toEqual({ date: '2026-12-02', done: 2 });
  });

  it('has no best day in an empty week', () => {
    expect(computeWeeklyReview([], WEEK).bestDay).toBeNull();
  });

  it('groups finished tasks by label, most first', () => {
    const done = { is_completed: true, completed_at: '2026-12-01T09:00:00.000Z' };
    const r = computeWeeklyReview(
      [
        makeTask({ ...done, label: 'work' }),
        makeTask({ ...done, label: 'home' }),
        makeTask({ ...done, label: 'work' }),
        makeTask({ ...done }),
      ],
      WEEK,
    );
    expect(r.byLabel).toEqual([
      { label: 'work', done: 2 },
      { label: 'home', done: 1 },
      { label: null, done: 1 },
    ]);
  });

  it('lists what is still open this week and what is coming next week', () => {
    const open1 = makeTask({ scheduled_date: '2026-12-03' });
    const open2 = makeTask({ scheduled_date: '2026-11-30' });
    const due = makeTask({ due_date: '2026-12-09' });
    const r = computeWeeklyReview(
      [
        open1,
        open2,
        makeTask({ scheduled_date: '2026-12-01', is_completed: true }),
        makeTask({ scheduled_date: '2026-12-08' }),
        makeTask({ scheduled_date: '2026-12-08' }),
        makeTask({ scheduled_date: '2026-12-08', is_completed: true }),
        due,
        makeTask({ due_date: '2026-12-20' }), // later
      ],
      WEEK,
    );
    expect(r.open.map((x) => x.id)).toEqual([open2.id, open1.id]);
    expect(r.next.days.map((d) => d.planned)).toEqual([0, 2, 0, 0, 0, 0, 0]);
    expect(r.next.deadlines.map((x) => x.id)).toEqual([due.id]);
  });
});
