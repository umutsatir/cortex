// Backups: everything the user made, as one JSON file they keep. Free on every plan, since
// it's their data. Importing only adds and updates; it never deletes anything.
import type { Label, Subtask, Task } from '../types';

export const BACKUP_FORMAT = 'cortex-backup';
/** Bump when the file's shape changes, and keep reading the older versions. */
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exported_at: string;
  app_version: string;
  tasks: Task[];
  labels: Label[];
  subtasks: Subtask[];
  /** Synced settings by key (see `SYNCED_SETTINGS`); device-only ones aren't backed up. */
  settings: Record<string, unknown>;
}

export type BackupData = Pick<Backup, 'tasks' | 'labels' | 'subtasks' | 'settings'>;

export function createBackup(data: BackupData, exportedAt: string, appVersion: string): Backup {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exported_at: exportedAt, app_version: appVersion, ...data };
}

export const serializeBackup = (backup: Backup) => JSON.stringify(backup, null, 2);

export const backupFileName = (today: string) => `cortex-backup-${today}.json`;

export type BackupError = 'not-json' | 'not-backup' | 'too-new';

export type ParsedBackup = { ok: true; backup: Backup; skipped: number } | { ok: false; error: BackupError };

type Row = Record<string, unknown>;
const isRow = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => typeof v === 'string';
const strOrNull = (v: unknown) => v === null || typeof v === 'string';
const numOrNull = (v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v));
const oneOf = (v: unknown, values: readonly unknown[]) => v === null || values.includes(v);

const QUADRANTS = ['do_first', 'schedule', 'delegate', 'eliminate'] as const;
const PRIORITIES = ['low', 'medium', 'high'] as const;

function isTask(v: unknown): v is Task {
  if (!isRow(v)) return false;
  return (
    str(v.id) &&
    str(v.title) &&
    typeof v.is_completed === 'boolean' &&
    str(v.created_at) &&
    str(v.updated_at) &&
    oneOf(v.eisenhower_quadrant, QUADRANTS) &&
    oneOf(v.priority, PRIORITIES) &&
    numOrNull(v.estimated_minutes) &&
    [
      'scheduled_date',
      'timebox_start',
      'timebox_end',
      'due_date',
      'label',
      'notes',
      'recurrence',
      'completed_at',
    ].every((k) => strOrNull(v[k]))
  );
}

const isLabel = (v: unknown): v is Label => isRow(v) && str(v.id) && str(v.name) && str(v.color);

const isSubtask = (v: unknown): v is Subtask =>
  isRow(v) &&
  str(v.id) &&
  str(v.task_id) &&
  str(v.title) &&
  typeof v.is_completed === 'boolean' &&
  typeof v.position === 'number';

/** Keeps the rows that pass `check`, picking only the known fields (nothing extra gets stored). */
function rows<T>(list: unknown, check: (v: unknown) => v is T, fields: (keyof T)[]) {
  const all = Array.isArray(list) ? (list as unknown[]) : [];
  const good = all.filter(check).map((r) => Object.fromEntries(fields.map((f) => [f, r[f]])) as T);
  return { good, skipped: all.length - good.length };
}

const TASK_FIELDS: (keyof Task)[] = [
  'id',
  'title',
  'is_completed',
  'scheduled_date',
  'timebox_start',
  'timebox_end',
  'eisenhower_quadrant',
  'due_date',
  'estimated_minutes',
  'priority',
  'label',
  'notes',
  'recurrence',
  'completed_at',
  'created_at',
  'updated_at',
];

/** Reads a backup file; rows that don't look right are left out and counted in `skipped`. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not-json' }; // the error itself says nothing the user can act on
  }
  if (!isRow(raw) || raw.format !== BACKUP_FORMAT || typeof raw.version !== 'number') {
    return { ok: false, error: 'not-backup' };
  }
  if (raw.version > BACKUP_VERSION) return { ok: false, error: 'too-new' };

  const tasks = rows(raw.tasks, isTask, TASK_FIELDS);
  const labels = rows(raw.labels, isLabel, ['id', 'name', 'color']);
  const subtasks = rows(raw.subtasks, isSubtask, ['id', 'task_id', 'title', 'is_completed', 'position']);
  const backup = createBackup(
    {
      tasks: tasks.good,
      labels: labels.good,
      subtasks: subtasks.good,
      settings: isRow(raw.settings) ? raw.settings : {},
    },
    str(raw.exported_at) ? (raw.exported_at as string) : '',
    str(raw.app_version) ? (raw.app_version as string) : '',
  );
  return { ok: true, backup, skipped: tasks.skipped + labels.skipped + subtasks.skipped };
}

/** What importing a backup changes. */
export interface ImportPlan {
  /** Tasks to add or overwrite, as they are in the backup (label ids already mapped). */
  tasks: Task[];
  labels: Label[];
  subtasks: Subtask[];
}

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/**
 * Merges a backup into what's here: missing rows are added, a task in both keeps whichever was
 * edited last, and nothing is removed. A backup label with the name of one here becomes that
 * one, so importing twice (or on another Mac) doesn't make duplicate labels.
 */
export function planImport(current: Omit<BackupData, 'settings'>, backup: BackupData): ImportPlan {
  const labelIds = new Map<string, string>();
  const labels: Label[] = [];
  for (const label of backup.labels) {
    const match =
      current.labels.find((l) => l.id === label.id) ?? current.labels.find((l) => sameName(l.name, label.name));
    if (match) labelIds.set(label.id, match.id);
    else labels.push(label);
  }

  const here = new Map(current.tasks.map((t) => [t.id, t]));
  const tasks = backup.tasks
    .filter((t) => {
      const mine = here.get(t.id);
      return !mine || t.updated_at > mine.updated_at;
    })
    .map((t) => (t.label && labelIds.has(t.label) ? { ...t, label: labelIds.get(t.label)! } : t));

  const taskIds = new Set([...here.keys(), ...tasks.map((t) => t.id)]);
  const stepIds = new Set(current.subtasks.map((s) => s.id));
  const subtasks = backup.subtasks.filter((s) => !stepIds.has(s.id) && taskIds.has(s.task_id));

  return { tasks, labels, subtasks };
}
