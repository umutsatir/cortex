import { describe, expect, it } from 'vitest';
import { computeStats } from './stats';
import { makeTask } from '../test/stores';

describe('computeStats', () => {
  const TODAY = '2026-11-26';

  it('counts planned and done per day for the last 7 days ending today', () => {
    const s = computeStats(
      [
        makeTask({ scheduled_date: TODAY }),
        makeTask({ scheduled_date: TODAY, is_completed: true, completed_at: '2026-11-26T09:00:00.000Z' }),
        // Planned earlier, completed today (local time): counts as done today.
        makeTask({ scheduled_date: '2026-11-21', is_completed: true, completed_at: '2026-11-26T08:00:00.000Z' }),
        // Completed without a timestamp: counts on its scheduled day.
        makeTask({ scheduled_date: '2026-11-22', is_completed: true }),
        makeTask({ scheduled_date: '2026-11-19' }), // outside the window
      ],
      TODAY,
    );
    expect(s.perDay.map((d) => d.date)).toEqual([
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
    ]);
    expect(s.perDay.map((d) => [d.planned, d.done])).toEqual([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [0, 0],
      [0, 0],
      [2, 2],
    ]);
    expect(s.week).toEqual({ planned: 4, done: 3 });
    expect(s.today).toEqual({ planned: 2, done: 1, timeboxed: 0, estimated: 0 });
  });

  it('completed_at is read in local time (23:30 UTC is the next day in Berlin)', () => {
    const s = computeStats(
      [makeTask({ scheduled_date: '2026-11-25', is_completed: true, completed_at: '2026-11-25T23:30:00.000Z' })],
      TODAY,
    );
    expect(s.perDay.slice(-1)[0]?.done).toBe(1);
  });

  it("sums today's timeboxed and estimated minutes", () => {
    const s = computeStats(
      [
        makeTask({ scheduled_date: TODAY, timebox_start: '09:00', timebox_end: '10:30', estimated_minutes: 60 }),
        makeTask({ scheduled_date: TODAY, timebox_start: '11:00', timebox_end: null, estimated_minutes: 15 }),
        makeTask({ scheduled_date: '2026-11-25', timebox_start: '09:00', timebox_end: '10:00', estimated_minutes: 30 }),
      ],
      TODAY,
    );
    expect(s.today).toMatchObject({ timeboxed: 90, estimated: 75 });
  });

  it('streak counts consecutive done days ending today, or yesterday if today is empty', () => {
    const done = (d: string) => makeTask({ scheduled_date: d, is_completed: true });
    expect(computeStats([done(TODAY), done('2026-11-25'), done('2026-11-24'), done('2026-11-22')], TODAY).streak).toBe(
      3,
    );
    expect(computeStats([done('2026-11-25'), done('2026-11-24')], TODAY).streak).toBe(2);
    expect(computeStats([done('2026-11-24')], TODAY).streak).toBe(0);
    expect(computeStats([], TODAY).streak).toBe(0);
  });

  it('accuracy is the median took/planned ratio once there are 3 samples', () => {
    // Block starts 09:00 local (08:00Z in Berlin winter time).
    const timed = (doneAtZ: string, over = {}) =>
      makeTask({
        scheduled_date: TODAY,
        timebox_start: '09:00',
        timebox_end: '10:00',
        is_completed: true,
        completed_at: doneAtZ,
        ...over,
      });
    const two = [timed('2026-11-26T08:30:00.000Z'), timed('2026-11-26T09:00:00.000Z')];
    expect(computeStats(two, TODAY)).toMatchObject({ accuracy: null, accuracySamples: 2 });

    const s = computeStats(
      [
        ...two, // 30/60 = 0.5, 60/60 = 1
        timed('2026-11-26T08:45:00.000Z', { estimated_minutes: 15 }), // 45/15 = 3 (estimate wins over block)
        timed('2026-11-26T08:02:00.000Z'), // took 2 min: ignored (< 5)
        timed('2026-11-26T17:00:00.000Z'), // 9 h: ignored (> 8 h)
        timed('2026-11-26T09:00:00.000Z', { scheduled_date: '2026-11-10' }), // outside the 7 days
      ],
      TODAY,
    );
    expect(s).toMatchObject({ accuracy: 1, accuracySamples: 3 });
  });
});
