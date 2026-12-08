import { describe, expect, it } from 'vitest';
import { backupFileName, createBackup, parseBackup, planImport, serializeBackup, BACKUP_VERSION } from './backup';
import { makeTask } from '../test/stores';
import type { Label, Subtask } from '../types';

const label = (id: string, name: string): Label => ({ id, name, color: '#10B981' });
const step = (id: string, task_id: string): Subtask => ({ id, task_id, title: id, is_completed: false, position: 1 });

const data = {
  tasks: [makeTask({ id: 't1', title: 'Write', label: 'l1' })],
  labels: [label('l1', 'Work')],
  subtasks: [step('s1', 't1')],
  settings: { language: 'tr', workStart: 540 },
};

describe('backup file', () => {
  it('round-trips through JSON', () => {
    const backup = createBackup(data, '2026-11-26T10:00:00.000Z', '0.8.0');
    const parsed = parseBackup(serializeBackup(backup));
    expect(parsed).toEqual({ ok: true, backup, skipped: 0 });
  });

  it('names the file after the day', () => {
    expect(backupFileName('2026-11-26')).toBe('cortex-backup-2026-11-26.json');
  });

  it('refuses files that aren’t a Cortex backup, or are from a newer version', () => {
    expect(parseBackup('{oops')).toEqual({ ok: false, error: 'not-json' });
    expect(parseBackup('[]')).toEqual({ ok: false, error: 'not-backup' });
    expect(parseBackup(JSON.stringify({ format: 'other', version: 1 }))).toEqual({ ok: false, error: 'not-backup' });
    const newer = { ...createBackup(data, '', ''), version: BACKUP_VERSION + 1 };
    expect(parseBackup(JSON.stringify(newer))).toEqual({ ok: false, error: 'too-new' });
  });

  it('leaves out malformed rows and extra fields, and counts what it left out', () => {
    const raw = {
      ...createBackup(data, '', ''),
      tasks: [{ ...data.tasks[0], extra: 'x' }, { id: 't2' }, { ...data.tasks[0], id: 't3', priority: 'urgent' }],
      labels: [...data.labels, { id: 'l2' }],
      subtasks: 'nope',
      settings: null,
    };
    const parsed = parseBackup(JSON.stringify(raw));
    if (!parsed.ok) throw new Error('expected a backup');
    expect(parsed.backup.tasks).toEqual(data.tasks);
    expect(parsed.backup.labels).toEqual(data.labels);
    expect(parsed.backup.subtasks).toEqual([]);
    expect(parsed.backup.settings).toEqual({});
    expect(parsed.skipped).toBe(3);
  });
});

describe('planImport', () => {
  const empty = { tasks: [], labels: [], subtasks: [] };

  it('adds everything into an empty app', () => {
    expect(planImport(empty, data)).toEqual({ tasks: data.tasks, labels: data.labels, subtasks: data.subtasks });
  });

  it('adds nothing when importing the same backup again', () => {
    expect(planImport(data, data)).toEqual({ tasks: [], labels: [], subtasks: [] });
  });

  it('keeps whichever version of a task was edited last', () => {
    const older = makeTask({ id: 't1', title: 'Old', updated_at: '2026-01-01T00:00:00.000Z' });
    const newer = makeTask({ id: 't1', title: 'New', updated_at: '2026-02-01T00:00:00.000Z' });
    expect(planImport({ ...empty, tasks: [older] }, { ...data, tasks: [newer], subtasks: [] }).tasks).toEqual([newer]);
    expect(planImport({ ...empty, tasks: [newer] }, { ...data, tasks: [older], subtasks: [] }).tasks).toEqual([]);
  });

  it('maps a backup label onto the one here with the same name', () => {
    const plan = planImport({ ...empty, labels: [label('mine', 'work ')] }, data);
    expect(plan.labels).toEqual([]);
    expect(plan.tasks[0].label).toBe('mine');
  });

  it('skips checklist steps whose task is in neither place', () => {
    const plan = planImport(empty, { ...data, subtasks: [step('s1', 't1'), step('s2', 'gone')] });
    expect(plan.subtasks.map((s) => s.id)).toEqual(['s1']);
  });
});
