import { describe, expect, it } from 'vitest';
import { checklistOf, checklistProgress, copyChecklist, nextPosition } from './checklist';
import { derivedId } from './ids';
import type { Subtask } from '../types';

const step = (id: string, over: Partial<Subtask> = {}): Subtask => ({
  id,
  task_id: 't',
  title: id,
  is_completed: false,
  position: 1,
  ...over,
});

describe('checklist', () => {
  const items = [step('b', { position: 2, is_completed: true }), step('a'), step('x', { task_id: 'other' })];

  it('lists a task’s steps in order', () => {
    expect(checklistOf(items, 't').map((s) => s.id)).toEqual(['a', 'b']);
  });

  it('counts progress; null without steps', () => {
    expect(checklistProgress(items, 't')).toEqual({ done: 1, total: 2 });
    expect(checklistProgress(items, 'none')).toBeNull();
  });

  it('adds new steps after the last one', () => {
    expect(nextPosition([])).toBe(1);
    expect(nextPosition(checklistOf(items, 't'))).toBe(3);
  });

  it('copies steps unchecked, with ids derived from the new task', () => {
    expect(copyChecklist(checklistOf(items, 't'), 'n')).toEqual([
      { ...step('a'), id: derivedId('n', 'a'), task_id: 'n' },
      { ...step('b', { position: 2 }), id: derivedId('n', 'b'), task_id: 'n' },
    ]);
  });
});
