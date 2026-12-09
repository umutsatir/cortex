import { describe, expect, it } from 'vitest';
import { parseTask } from './parseTask';

// Thursday 2026-11-26, 10:00 local
const now = new Date(2026, 10, 26, 10, 0);
const p = (s: string) => parseTask(s, { now });

describe('repeat in quick entry', () => {
  it.each([
    ['Water plants every 3 days', 'Water plants', 'day:3'],
    ['Review every other week', 'Review', 'week:2'],
    ['Taxes every 2 years', 'Taxes', 'year:2'],
    ['Çiçek sula 3 günde bir', 'Çiçek sula', 'day:3'],
    ['Toplantı her 2 haftada bir', 'Toplantı', 'week:2'],
    ['Kontrol iki yılda bir', 'Kontrol', 'year:2'],
    ['Sync every year', 'Sync', 'year:1'],
    ['Vergi her sene', 'Vergi', 'year:1'],
    ['Old ones still: every week', 'Old ones still:', 'weekly'],
    ['Spor her gün', 'Spor', 'daily'],
  ])('%s', (input, title, recurrence) => {
    expect(p(input)).toMatchObject({ title, recurrence });
  });

  it('monthly rules fall on the day of the month they start', () => {
    expect(p('Rent every month')).toMatchObject({ title: 'Rent', recurrence: 'month:1:26' });
    expect(p('Kira her ay 1.12')).toMatchObject({ title: 'Kira', recurrence: 'month:1:1', date: '2026-12-01' });
    expect(p('Report every 3 months')).toMatchObject({ recurrence: 'month:3:26' });
    expect(p('Fatura 2 ayda bir')).toMatchObject({ title: 'Fatura', recurrence: 'month:2:26' });
  });

  it('several weekdays repeat weekly on those days, starting on the first coming one', () => {
    expect(p('Gym every mon, wed and fri')).toMatchObject({
      title: 'Gym',
      recurrence: 'week:1:1,3,5',
      date: '2026-11-27',
    });
    expect(p('Yoga her salı ve perşembe')).toMatchObject({
      title: 'Yoga',
      recurrence: 'week:1:2,4',
      date: '2026-11-26',
    });
    // One weekday stays the old rule.
    expect(p('1:1 every monday')).toMatchObject({ recurrence: 'weekly', date: '2026-11-30' });
  });

  it('marks the repeat words as one token', () => {
    expect(p('Gym every mon wed').tokens).toEqual([{ kind: 'repeat', text: 'every mon wed', start: 4, end: 17 }]);
  });
});
