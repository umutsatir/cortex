import { describe, expect, it } from 'vitest';
import { menuBarTitle, todaysBlocks, type Block } from './menuBar';
import type { CalEvent } from './calendarEvents';
import { makeTask } from '../test/stores';

const block = (start: number, end: number, title = 'Write'): Block => ({
  key: `${start}`,
  title,
  start,
  end,
  kind: 'task',
});

describe('todaysBlocks', () => {
  const TODAY = '2026-11-26';
  const event = (
    id: string,
    calendarId: string,
    start: string,
    end: string,
    over: Partial<CalEvent> = {},
  ): CalEvent => ({
    id,
    calendarId,
    title: id,
    start,
    end,
    allDay: false,
    startDate: null,
    endDate: null,
    ...over,
  });
  const accounts = [
    {
      id: 'apple:a',
      calendars: [
        { id: 'work', enabled: true },
        { id: 'off', enabled: false },
      ],
    },
  ];
  const months = {
    'apple:a|2026-11': {
      events: [
        event('standup', 'work', '2026-11-26T08:30:00', '2026-11-26T09:00:00'),
        event('hidden', 'off', '2026-11-26T10:00:00', '2026-11-26T11:00:00'),
        event('holiday', 'work', '', '', { allDay: true, startDate: TODAY, endDate: '2026-11-27' }),
        event('overnight', 'work', '2026-11-25T23:00:00', '2026-11-26T01:00:00'),
      ],
    },
  };

  it('keeps open timeboxed tasks for today and timed events from enabled calendars, by start', () => {
    const tasks = [
      makeTask({ id: 'a', title: 'Write', scheduled_date: TODAY, timebox_start: '09:00', timebox_end: '10:00' }),
      makeTask({ id: 'b', scheduled_date: TODAY, timebox_start: '07:00', timebox_end: '08:00', is_completed: true }),
      makeTask({ id: 'c', scheduled_date: TODAY, timebox_start: '11:00', timebox_end: null }),
      makeTask({ id: 'd', scheduled_date: '2026-11-25', timebox_start: '09:00', timebox_end: '10:00' }),
    ];
    expect(todaysBlocks(tasks, accounts, months, TODAY).map((b) => [b.kind, b.title, b.start, b.end])).toEqual([
      ['event', 'standup', 510, 540],
      ['task', 'Write', 540, 600],
    ]);
  });

  it('is empty without tasks or a loaded month', () => {
    expect(todaysBlocks([], accounts, {}, TODAY)).toEqual([]);
  });
});

describe('menuBarTitle', () => {
  const blocks = [block(9 * 60, 10 * 60), block(14 * 60, 16 * 60 + 30, 'Deep work')];

  it('shows the block in progress with the time left', () => {
    expect(menuBarTitle(blocks, 9 * 60 + 48, 'en')).toBe('Write · 12m left');
    expect(menuBarTitle(blocks, 14 * 60, 'en')).toBe('Deep work · 2h 30m left');
    expect(menuBarTitle(blocks, 15 * 60, 'en')).toBe('Deep work · 1h 30m left');
    expect(menuBarTitle(blocks, 15 * 60 + 30, 'en')).toBe('Deep work · 1h 0m left');
  });

  it('shows the next block when none is in progress; end is exclusive', () => {
    expect(menuBarTitle(blocks, 8 * 60, 'en')).toBe('09:00 Write');
    expect(menuBarTitle(blocks, 10 * 60, 'en')).toBe('14:00 Deep work');
  });

  it('returns null when nothing is left today', () => {
    expect(menuBarTitle(blocks, 16 * 60 + 30, 'en')).toBeNull();
    expect(menuBarTitle([], 0, 'en')).toBeNull();
  });

  it('translates and uses a placeholder for untitled blocks', () => {
    expect(menuBarTitle([block(600, 630, '')], 610, 'tr')).toBe('(Başlıksız) · 20m kaldı');
    expect(menuBarTitle([block(600, 630, '')], 500, 'en')).toBe('10:00 (No title)');
  });

  it('clips long titles to 28 characters with an ellipsis', () => {
    const long = 'A'.repeat(40);
    expect(menuBarTitle([block(600, 630, long)], 500, 'en')).toBe(`10:00 ${'A'.repeat(27)}…`);
    expect(menuBarTitle([block(600, 630, 'B'.repeat(28))], 500, 'en')).toBe(`10:00 ${'B'.repeat(28)}`);
  });

  it('uses the first matching block in list order', () => {
    expect(menuBarTitle([block(600, 700, 'first'), block(610, 620, 'second')], 615, 'en')).toBe('first · 1h 25m left');
  });
});
