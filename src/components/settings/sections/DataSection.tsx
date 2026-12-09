import { useT } from '../../../hooks/useT';
import { useBackup } from '../../../hooks/useBackup';
import { SettingRow } from '../controls/SettingRow';
import { SmallButton } from '../controls/SmallButton';

/** Backups: free on every plan, since it's the user's own data. */
export function DataSection() {
  const t = useT();
  const { busy, exportBackup, importBackup } = useBackup();
  return (
    <div>
      <SettingRow
        label={t('Export backup')}
        hint={t('Saves your tasks, checklists, labels and settings as one JSON file.')}
      >
        <SmallButton onClick={() => void exportBackup()} disabled={busy}>
          {t('Export…')}
        </SmallButton>
      </SettingRow>
      <SettingRow
        label={t('Import backup')}
        hint={t('Adds what’s in a backup. Nothing here is deleted; a task in both keeps its latest edit.')}
      >
        <SmallButton onClick={() => void importBackup()} disabled={busy}>
          {t('Import…')}
        </SmallButton>
      </SettingRow>
    </div>
  );
}
