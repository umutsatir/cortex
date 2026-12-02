import { describe, expect, it } from 'vitest';
import { blockBox, blockTextLayout, layoutTimebox, nowLine, nowScrollTop, previewMinutes } from './timeboxLayout';
import type { DayEvent } from './calendarEvents';
import type { Task } from '../types';

const task = (over: Partial<Task>): Task => ({
  id: 't',
  title: 'x',
  is_completed: false,
  scheduled_date: '2026-11-30',
  timebox_start: null,
  timebox_end: null,
  eisenhower_quadrant: null,
  due_date: null,
  estimated_minutes: null,
  priority: null,
  label: null,
  notes: null,
  recurrence: null,
  completed_at: null,
  created_at: '',
  updated_at: '',
  ...over,
});
const event = (over: Partial<DayEvent>): DayEvent => ({
  key: 'e',
  accountId: 'a',
  calendarId: 'c',
  title: 'Meeting',
  allDay: false,
  startMin: 600,
  endMin: 660,
  continuesBefore: false,
  continuesAfter: false,
  ...over,
});

describe('layoutTimebox', () => {
  it('puts a task and an overlapping event side by side', () => {
    const out = layoutTimebox(
      [task({ id: 'a', timebox_start: '10:00', timebox_end: '11:00' })],
      [event({ key: 'm', startMin: 630, endMin: 690 })],
    );
    expect(out.map((p) => [p.item.kind, p.start, p.end, p.col, p.totalCols])).toEqual([
      ['task', 600, 660, 0, 2],
      ['event', 630, 690, 1, 2],
    ]);
  });

  it('skips all-day events and those over before the grid, clips early starts', () => {
    const out = layoutTimebox(
      [],
      [
        event({ key: 'allday', allDay: true, startMin: 0, endMin: 1440 }),
        event({ key: 'early', startMin: 240, endMin: 300 }),
        event({ key: 'overnight', startMin: 0, endMin: 420 }),
      ],
    );
    expect(out.map((p) => [p.item.kind === 'event' && p.item.event.key, p.start, p.end])).toEqual([
      ['overnight', 360, 420],
    ]);
  });
});

describe('blockBox', () => {
  it('splits the block area into columns with a gap', () => {
    expect(blockBox(0, 1)).toEqual({ left: 52, width: 240 });
    expect(blockBox(1, 2)).toEqual({ left: 174, width: 118 });
  });
});

describe('previewMinutes', () => {
  it('prefers the block length, then the estimate, then an hour, at least 15', () => {
    expect(previewMinutes(task({ timebox_start: '09:00', timebox_end: '09:45', estimated_minutes: 90 }))).toBe(45);
    expect(previewMinutes(task({ estimated_minutes: 90 }))).toBe(90);
    expect(previewMinutes(task({}))).toBe(60);
    expect(previewMinutes(undefined)).toBe(60);
    expect(previewMinutes(task({ estimated_minutes: 5 }))).toBe(15);
  });
});

describe('nowLine', () => {
  it('places the line on the same day inside the grid', () => {
    expect(nowLine('2026-11-30', new Date(2026, 10, 30, 9, 30))).toEqual({ offset: 210, minutes: 570 });
  });

  it('hides it on other days and before the grid starts', () => {
    expect(nowLine('2026-11-29', new Date(2026, 10, 30, 9, 30))).toBeNull();
    expect(nowLine('2026-11-30', new Date(2026, 10, 30, 5, 59))).toBeNull();
  });
});

describe('nowScrollTop', () => {
  it('opens 120px above the now line', () => {
    expect(nowScrollTop('2026-11-30', new Date(2026, 10, 30, 9, 30))).toBe(90);
  });
  it('never scrolls above the top', () => {
    expect(nowScrollTop('2026-11-30', new Date(2026, 10, 30, 7, 0))).toBe(0);
  });
  it('is null on other days and outside the grid', () => {
    expect(nowScrollTop('2026-11-29', new Date(2026, 10, 30, 9, 30))).toBeNull();
    expect(nowScrollTop('2026-11-30', new Date(2026, 10, 30, 5, 0))).toBeNull();
  });
});

describe('blockTextLayout', () => {
  it('keeps the time row whole and clamps the title to what is left', () => {
    expect(blockTextLayout(60)).toEqual({ titleLines: 1, showMeta: true }); // 1 hour
    expect(blockTextLayout(90)).toEqual({ titleLines: 3, showMeta: true }); // 1.5 hours
    expect(blockTextLayout(120)).toEqual({ titleLines: 4, showMeta: true }); // 2 hours
  });

  it('drops the time row when it would be cut off', () => {
    expect(blockTextLayout(54)).toEqual({ titleLines: 1, showMeta: true });
    expect(blockTextLayout(53)).toEqual({ titleLines: 2, showMeta: false });
    expect(blockTextLayout(45)).toEqual({ titleLines: 1, showMeta: false }); // 45 minutes
  });

  it('always shows at least one title line', () => {
    expect(blockTextLayout(24)).toEqual({ titleLines: 1, showMeta: false });
  });
});
