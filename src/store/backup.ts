// Reading every store into a backup, and merging one back in as a single undo step.
import { planImport, type BackupData } from '../lib/backup';
import { readSettings, SYNCED_SETTINGS } from '../lib/settings';
import { useGeneralStore } from './generalStore';
import { useLabelStore } from './labelStore';
import { useSubtaskStore } from './subtaskStore';
import { useTaskStore } from './taskStore';

/** What a backup holds right now: tasks, labels, checklists and the synced settings. */
export function currentBackupData(): BackupData {
  const general = useGeneralStore.getState();
  return {
    tasks: useTaskStore.getState().tasks,
    labels: useLabelStore.getState().labels,
    subtasks: useSubtaskStore.getState().subtasks,
    settings: Object.fromEntries(SYNCED_SETTINGS.map((key) => [key, general[key]])),
  };
}

export interface ImportResult {
  tasks: number;
  labels: number;
  subtasks: number;
  settings: number;
}

/** Merges `backup` into the app (see `planImport`); undo reverts all of it at once. */
export async function importBackupData(backup: BackupData): Promise<ImportResult> {
  const plan = planImport(currentBackupData(), backup);
  const general = useGeneralStore.getState();
  const rows = Object.entries(backup.settings).map(([key, value]) => ({ key, value: JSON.stringify(value) }));
  const read = readSettings(rows, SYNCED_SETTINGS, general);
  const settings = Object.fromEntries(
    Object.entries(read).filter(([key, value]) => general[key as keyof typeof general] !== value),
  );
  const before = Object.fromEntries(Object.keys(settings).map((key) => [key, general[key as keyof typeof general]]));

  const result = {
    tasks: plan.tasks.length,
    labels: plan.labels.length,
    subtasks: plan.subtasks.length,
    settings: Object.keys(settings).length,
  };
  if (Object.values(result).every((n) => n === 0)) return result;

  const tasks = useTaskStore.getState();
  await tasks.batch(
    'Import backup',
    async () => {
      await tasks.putTasks(plan.tasks);
      useLabelStore.getState().putLabels(plan.labels);
      useSubtaskStore.getState().restore(plan.subtasks);
      useGeneralStore.setState(settings);
    },
    () => {
      for (const label of plan.labels) useLabelStore.getState().deleteLabel(label.id);
      for (const step of plan.subtasks) useSubtaskStore.getState().remove(step.id);
      useGeneralStore.setState(before);
    },
  );
  return result;
}
