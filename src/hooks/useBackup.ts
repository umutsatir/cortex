import { useState } from 'react';
import { backupFileName, createBackup, parseBackup, serializeBackup, type BackupError } from '../lib/backup';
import { appVersion, openTextFile, saveTextFile } from '../lib/backupFile';
import { todayYmd } from '../lib/date';
import { undoLast } from '../lib/actions';
import { currentBackupData, importBackupData } from '../store/backup';
import { toast } from '../store/toastStore';
import { useT } from './useT';

const PARSE_ERRORS: Record<BackupError, string> = {
  'not-json': 'That file isn’t a Cortex backup.',
  'not-backup': 'That file isn’t a Cortex backup.',
  'too-new': 'This backup is from a newer Cortex. Update the app, then import it.',
};

/** Export and import for Settings › Data; `busy` while a dialog or import is running. */
export function useBackup() {
  const t = useT();
  const [busy, setBusy] = useState(false);

  /** Runs `work` with the buttons disabled; a failure is logged and shown as `failure`. */
  const run = async (failure: string, work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      console.error('[backup]', failure, e);
      toast(t(failure));
    } finally {
      setBusy(false);
    }
  };

  const exportBackup = () =>
    run('Couldn’t save the backup.', async () => {
      const backup = createBackup(currentBackupData(), new Date().toISOString(), await appVersion());
      if (await saveTextFile(backupFileName(todayYmd()), serializeBackup(backup))) toast(t('Backup saved'));
    });

  const importBackup = () =>
    run('Couldn’t read the backup.', async () => {
      const text = await openTextFile();
      if (text === null) return;
      const parsed = parseBackup(text);
      if (!parsed.ok) {
        toast(t(PARSE_ERRORS[parsed.error]));
        return;
      }
      if (parsed.skipped > 0) console.error(`[backup] Left out ${parsed.skipped} unreadable rows`);
      const result = await importBackupData(parsed.backup);
      const changed = result.tasks + result.labels + result.subtasks + result.settings;
      if (changed === 0) {
        toast(t('Everything in this backup is already here'));
        return;
      }
      toast(t('Backup imported: {n} tasks').replace('{n}', String(result.tasks)), {
        label: t('Undo'),
        run: () => void undoLast(),
      });
    });

  return { busy, exportBackup, importBackup };
}
