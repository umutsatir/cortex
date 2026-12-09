import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSubtaskStore } from './subtaskStore';
import { useTaskStore } from './taskStore';
import { addStep, deleteStep, renameStep, toggleStep, undoLast } from '../lib/actions';
import { checklistOf } from '../lib/checklist';
import { derivedId } from '../lib/ids';
import { makeTask, pinNow, resetStores, TODAY } from '../test/stores';

const steps = (taskId = 't') => checklistOf(useSubtaskStore.getState().subtasks, taskId);
const titles = (taskId = 't') => steps(taskId).map((s) => s.title);
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  pinNow();
  resetStores();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('checklist steps', () => {
  it('adds trimmed steps in order and ignores empty ones', async () => {
    addStep('t', ' Pack ');
    addStep('t', '   ');
    addStep('t', 'Go');
    await flush();
    expect(titles()).toEqual(['Pack', 'Go']);
  });

  it('each change undoes in one step', async () => {
    addStep('t', 'Pack');
    await flush();
    const [step] = steps();
    toggleStep(step);
    await flush();
    renameStep(steps()[0], 'Pack bag');
    await flush();
    expect(steps()[0]).toMatchObject({ title: 'Pack bag', is_completed: true });

    await undoLast();
    expect(steps()[0]).toMatchObject({ title: 'Pack', is_completed: true });
    await undoLast();
    expect(steps()[0].is_completed).toBe(false);
    await undoLast();
    expect(steps()).toEqual([]);
  });

  it('an empty title deletes the step; undo brings it back', async () => {
    addStep('t', 'Pack');
    await flush();
    renameStep(steps()[0], ' ');
    await flush();
    expect(steps()).toEqual([]);
    await undoLast();
    expect(titles()).toEqual(['Pack']);
  });

  it('deleteStep removes it; renaming to the same title records nothing', async () => {
    addStep('t', 'Pack');
    await flush();
    renameStep(steps()[0], 'Pack');
    deleteStep(steps()[0]);
    await flush();
    expect(steps()).toEqual([]);
    expect(useTaskStore.getState().undoStack.map((e) => e.label)).toEqual(['Add step', 'Delete step']);
  });

  it('completing a repeating task copies its checklist, unchecked, to the next one; undo removes it', async () => {
    useTaskStore.setState({ tasks: [makeTask({ id: 'r', recurrence: 'daily', scheduled_date: TODAY })] });
    addStep('r', 'Warm up');
    await flush();
    toggleStep(steps('r')[0]);
    await flush();
    await useTaskStore.getState().toggleComplete('r');
    const next = derivedId('r', 'next');
    expect(steps(next)).toEqual([expect.objectContaining({ title: 'Warm up', is_completed: false, task_id: next })]);
    expect(steps('r')[0].is_completed).toBe(true);

    await undoLast();
    expect(steps(next)).toEqual([]);
  });
});
