// Pure helpers that currently live outside src/lib. Imported from their current paths on purpose:
// when they move, only these import lines should need to change.
import { describe, expect, it } from 'vitest';
import { menuBarTitle } from '../hooks/useBackground';
import { computeStats } from '../components/common/StatsDialog';
import { formatDuration } from '../components/common/ParsePreview';
import { formatTimeStr, getBlockColor } from '../components/timebox/Timebox';
import { formatShortcut, shortcutFromEvent } from '../lib/shortcut';
import { makeTask } from './stores';

type Block = Parameters<typeof menuBarTitle>[0][number];
const block = (start: number, end: number, title = 'Write'): Block => ({ key: `${start}`, title, start, end, kind: 'task' });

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

describe('computeStats', () => {
  const TODAY = '2026-11-26';

  it('counts planned and done per day for the last 7 days ending today', () => {
    const s = computeStats([
      makeTask({ scheduled_date: TODAY }),
      makeTask({ scheduled_date: TODAY, is_completed: true, completed_at: '2026-11-26T09:00:00.000Z' }),
      // Planned earlier, completed today (local time): counts as done today.
      makeTask({ scheduled_date: '2026-11-21', is_completed: true, completed_at: '2026-11-26T08:00:00.000Z' }),
      // Completed without a timestamp: counts on its scheduled day.
      makeTask({ scheduled_date: '2026-11-22', is_completed: true }),
      makeTask({ scheduled_date: '2026-11-19' }), // outside the window
    ], TODAY);
    expect(s.perDay.map((d) => d.date)).toEqual([
      '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26',
    ]);
    expect(s.perDay.map((d) => [d.planned, d.done])).toEqual([[0, 0], [1, 0], [1, 1], [0, 0], [0, 0], [0, 0], [2, 2]]);
    expect(s.week).toEqual({ planned: 4, done: 3 });
    expect(s.today).toEqual({ planned: 2, done: 1, timeboxed: 0, estimated: 0 });
  });

  it("completed_at is read in local time (23:30 UTC is the next day in Berlin)", () => {
    const s = computeStats([makeTask({ scheduled_date: '2026-11-25', is_completed: true, completed_at: '2026-11-25T23:30:00.000Z' })], TODAY);
    expect(s.perDay.slice(-1)[0]?.done).toBe(1);
  });

  it("sums today's timeboxed and estimated minutes", () => {
    const s = computeStats([
      makeTask({ scheduled_date: TODAY, timebox_start: '09:00', timebox_end: '10:30', estimated_minutes: 60 }),
      makeTask({ scheduled_date: TODAY, timebox_start: '11:00', timebox_end: null, estimated_minutes: 15 }),
      makeTask({ scheduled_date: '2026-11-25', timebox_start: '09:00', timebox_end: '10:00', estimated_minutes: 30 }),
    ], TODAY);
    expect(s.today).toMatchObject({ timeboxed: 90, estimated: 75 });
  });

  it('streak counts consecutive done days ending today, or yesterday if today is empty', () => {
    const done = (d: string) => makeTask({ scheduled_date: d, is_completed: true });
    expect(computeStats([done(TODAY), done('2026-11-25'), done('2026-11-24'), done('2026-11-22')], TODAY).streak).toBe(3);
    expect(computeStats([done('2026-11-25'), done('2026-11-24')], TODAY).streak).toBe(2);
    expect(computeStats([done('2026-11-24')], TODAY).streak).toBe(0);
    expect(computeStats([], TODAY).streak).toBe(0);
  });

  it('accuracy is the median took/planned ratio once there are 3 samples', () => {
    // Block starts 09:00 local (08:00Z in Berlin winter time).
    const timed = (doneAtZ: string, over = {}) => makeTask({
      scheduled_date: TODAY, timebox_start: '09:00', timebox_end: '10:00', is_completed: true, completed_at: doneAtZ, ...over,
    });
    const two = [timed('2026-11-26T08:30:00.000Z'), timed('2026-11-26T09:00:00.000Z')];
    expect(computeStats(two, TODAY)).toMatchObject({ accuracy: null, accuracySamples: 2 });

    const s = computeStats([
      ...two, // 30/60 = 0.5, 60/60 = 1
      timed('2026-11-26T08:45:00.000Z', { estimated_minutes: 15 }), // 45/15 = 3 (estimate wins over block)
      timed('2026-11-26T08:02:00.000Z'), // took 2 min: ignored (< 5)
      timed('2026-11-26T17:00:00.000Z'), // 9 h: ignored (> 8 h)
      timed('2026-11-26T09:00:00.000Z', { scheduled_date: '2026-11-10' }), // outside the 7 days
    ], TODAY);
    expect(s).toMatchObject({ accuracy: 1, accuracySamples: 3 });
  });
});

describe('formatDuration', () => {
  it.each([[0, '0m'], [5, '5m'], [59, '59m'], [60, '1h'], [90, '1h 30m'], [125, '2h 5m'], [120, '2h']])('%i -> %s', (m, out) => {
    expect(formatDuration(m)).toBe(out);
  });
});

describe('formatTimeStr', () => {
  it('passes 24h times through unchanged', () => {
    expect(formatTimeStr('09:05', '24h')).toBe('09:05');
    expect(formatTimeStr('00:00', '24h', 'tr')).toBe('00:00');
  });

  it('formats 12h times, dropping :00', () => {
    expect(formatTimeStr('00:00', '12h')).toBe('12 AM');
    expect(formatTimeStr('00:30', '12h')).toBe('12:30 AM');
    expect(formatTimeStr('09:05', '12h')).toBe('9:05 AM');
    expect(formatTimeStr('12:00', '12h')).toBe('12 PM');
    expect(formatTimeStr('13:45', '12h')).toBe('1:45 PM');
    expect(formatTimeStr('23:00', '12h')).toBe('11 PM');
  });

  it('uses Turkish AM/PM markers', () => {
    expect(formatTimeStr('09:00', '12h', 'tr')).toBe('9 ÖÖ');
    expect(formatTimeStr('15:30', '12h', 'tr')).toBe('3:30 ÖS');
  });
});

describe('getBlockColor', () => {
  it('mixes a label color into the surface', () => {
    expect(getBlockColor('#10B981')).toEqual({
      bg: 'color-mix(in srgb, #10B981 14%, var(--surface))',
      border: 'color-mix(in srgb, #10B981 45%, var(--surface))',
      text: 'var(--ink)',
      meta: 'color-mix(in srgb, #10B981 75%, var(--ink))',
    });
  });

  it('falls back to the same accent colors without a label', () => {
    const accent = getBlockColor(null);
    expect(getBlockColor()).toEqual(accent);
    expect(getBlockColor('')).toEqual(accent);
    expect(accent).toEqual({
      bg: 'var(--accent-soft)', border: 'var(--accent-line)', text: 'var(--ink)', meta: 'var(--accent-hover)',
    });
  });
});

describe('formatShortcut', () => {
  it.each([
    ['Alt+Space', '⌥Space'],
    ['Super+Shift+KeyK', '⇧⌘K'],
    ['Shift+Super+Control+Alt+Digit1', '⌃⌥⇧⌘1'],
    ['Control+Enter', '⌃↩'],
    ['Super+Comma', '⌘,'],
    ['Alt+ArrowUp', '⌥↑'],
    ['Super+F5', '⌘F5'],
  ])('%s -> %s', (accel, out) => {
    expect(formatShortcut(accel)).toBe(out);
  });
});

describe('shortcutFromEvent', () => {
  const ev = (over: Partial<KeyboardEvent>) =>
    ({ key: 'k', code: 'KeyK', metaKey: false, altKey: false, ctrlKey: false, shiftKey: false, ...over }) as KeyboardEvent;

  it('waits while only modifiers are held', () => {
    for (const key of ['Meta', 'Alt', 'Control', 'Shift']) expect(shortcutFromEvent(ev({ key, metaKey: true }))).toBeNull();
  });

  it('needs ⌘, ⌥ or ⌃ (Shift alone is not enough)', () => {
    expect(shortcutFromEvent(ev({}))).toEqual({ error: 'modifier' });
    expect(shortcutFromEvent(ev({ shiftKey: true }))).toEqual({ error: 'modifier' });
  });

  it('builds the accelerator in Control, Alt, Shift, Super order from the physical key code', () => {
    expect(shortcutFromEvent(ev({ metaKey: true, shiftKey: true }))).toEqual({ accel: 'Shift+Super+KeyK' });
    expect(shortcutFromEvent(ev({ key: ' ', code: 'Space', altKey: true }))).toEqual({ accel: 'Alt+Space' });
    expect(shortcutFromEvent(ev({ ctrlKey: true, altKey: true, shiftKey: true, metaKey: true }))).toEqual({ accel: 'Control+Alt+Shift+Super+KeyK' });
  });

  it('round-trips through formatShortcut', () => {
    const r = shortcutFromEvent(ev({ metaKey: true, shiftKey: true }));
    expect(r && 'accel' in r && formatShortcut(r.accel)).toBe('⇧⌘K');
  });
});
