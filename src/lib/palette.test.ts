import { describe, expect, it } from 'vitest';
import { fold, groupHeaderAt, jumpDate, matchByTitle, matchTasks } from './palette';
import { parseTask } from './parseTask';
import { makeTask } from '../test/stores';

describe('fold', () => {
  it('ignores case and accents, including the Turkish dotless i', () => {
    expect(fold('Çalış')).toBe('calis');
    expect(fold('IŞIK')).toBe('isik');
    expect(fold('Görüşme')).toBe('gorusme');
    expect(fold('İstanbul')).toBe('istanbul');
  });
});

describe('matchTasks', () => {
  it('finds tasks by title or notes, accent-insensitively', () => {
    const a = makeTask({ title: 'Çalışma planı' });
    const b = makeTask({ title: 'Call', notes: 'çalış notes' });
    const c = makeTask({ title: 'Other' });
    expect(matchTasks([a, b, c], fold('calis')).map((x) => x.id)).toEqual([a.id, b.id]);
  });

  it('returns nothing for an empty query', () => {
    expect(matchTasks([makeTask({ title: 'x' })], '')).toEqual([]);
  });

  it('lists open tasks first, then the latest scheduled date first, brain dump last', () => {
    const done = makeTask({ title: 'task done', is_completed: true, scheduled_date: '2026-12-01' });
    const old = makeTask({ title: 'task old', scheduled_date: '2026-11-01' });
    const recent = makeTask({ title: 'task recent', scheduled_date: '2026-11-20' });
    const dump = makeTask({ title: 'task dump', scheduled_date: null });
    expect(matchTasks([done, dump, old, recent], 'task').map((x) => x.id)).toEqual([
      recent.id,
      old.id,
      dump.id,
      done.id,
    ]);
  });

  it('caps the number of results', () => {
    const tasks = Array.from({ length: 12 }, () => makeTask({ title: 'same' }));
    expect(matchTasks(tasks, 'same')).toHaveLength(8);
    expect(matchTasks(tasks, 'same', 3)).toHaveLength(3);
  });
});

describe('matchByTitle', () => {
  const items = [{ title: 'Plan my day' }, { title: 'Günü planla' }, { title: 'Undo' }];

  it('keeps everything for an empty query', () => {
    expect(matchByTitle(items, '')).toBe(items);
  });

  it('filters by folded title', () => {
    expect(matchByTitle(items, fold('PLAN')).map((x) => x.title)).toEqual(['Plan my day', 'Günü planla']);
    expect(matchByTitle(items, fold('gunu')).map((x) => x.title)).toEqual(['Günü planla']);
  });
});

describe('jumpDate', () => {
  const now = new Date(2026, 10, 26, 10, 0); // Thursday

  it('returns the date when the query is only a date', () => {
    expect(jumpDate(parseTask('friday', { now }))).toBe('2026-11-27');
  });

  it('returns null when a time or label is recognised too, or no date', () => {
    expect(jumpDate(parseTask('friday 14:00', { now }))).toBeNull();
    expect(jumpDate(parseTask('call ali', { now }))).toBeNull();
    expect(jumpDate(null)).toBeNull();
  });
});

describe('groupHeaderAt', () => {
  it('shows a header at the start of each run of the same group', () => {
    const items = [{ group: 'Go to' }, { group: 'Tasks' }, { group: 'Tasks' }, { group: 'Actions' }] as const;
    expect(items.map((_, i) => groupHeaderAt([...items], i))).toEqual(['Go to', 'Tasks', null, 'Actions']);
  });
});
