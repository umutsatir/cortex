import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { currentBackupData, importBackupData } from './backup';
import { useTaskStore } from './taskStore';
import { useLabelStore } from './labelStore';
import { useSubtaskStore } from './subtaskStore';
import { useGeneralStore } from './generalStore';
import { makeTask, pinNow, resetStores, tasks } from '../test/stores';
import type { BackupData } from '../lib/backup';

const backup = (): BackupData => ({
  tasks: [makeTask({ id: 'b1', title: 'From backup', label: 'lb' })],
  labels: [{ id: 'lb', name: 'Home', color: '#6366F1' }],
  subtasks: [{ id: 'sb', task_id: 'b1', title: 'Step', is_completed: false, position: 1 }],
  settings: { language: 'tr', workStart: 600, notASetting: 1 },
});

beforeEach(() => {
  pinNow();
  resetStores();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('importBackupData', () => {
  it('adds the backup’s tasks, labels, steps and settings', async () => {
    useTaskStore.setState({ tasks: [makeTask({ id: 'mine' })] });
    const result = await importBackupData(backup());
    expect(result).toEqual({ tasks: 1, labels: 1, subtasks: 1, settings: 2 });
    expect(tasks().map((t) => t.id)).toEqual(['mine', 'b1']);
    expect(useLabelStore.getState().labels.map((l) => l.id)).toEqual(['lb']);
    expect(useSubtaskStore.getState().subtasks.map((s) => s.id)).toEqual(['sb']);
    expect(useGeneralStore.getState().language).toBe('tr');
    expect(useGeneralStore.getState().workStart).toBe(600);
  });

  it('undoes the whole import in one step', async () => {
    const language = useGeneralStore.getState().language;
    useTaskStore.setState({ tasks: [makeTask({ id: 'mine' })] });
    await importBackupData(backup());
    expect(await useTaskStore.getState().undo()).toBe('Import backup');
    expect(tasks().map((t) => t.id)).toEqual(['mine']);
    expect(useLabelStore.getState().labels).toEqual([]);
    expect(useSubtaskStore.getState().subtasks).toEqual([]);
    expect(useGeneralStore.getState().language).toBe(language);
  });

  it('changes nothing, and adds no undo step, when everything is already here', async () => {
    await importBackupData(backup());
    const steps = useTaskStore.getState().undoStack.length;
    expect(await importBackupData(backup())).toEqual({ tasks: 0, labels: 0, subtasks: 0, settings: 0 });
    expect(useTaskStore.getState().undoStack.length).toBe(steps);
  });

  it('round-trips the current data', async () => {
    await importBackupData(backup());
    const data = currentBackupData();
    expect(data.tasks.map((t) => t.id)).toEqual(['b1']);
    expect(data.settings.language).toBe('tr');
    expect(Object.keys(data.settings)).not.toContain('notASetting');
  });
});
