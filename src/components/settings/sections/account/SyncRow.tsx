import { formatDistanceToNow, parseISO } from 'date-fns';
import { useSyncStore } from '../../../../store/syncStore';
import { useDateLocale } from '../../../../hooks/useDateLocale';
import { useT } from '../../../../hooks/useT';
import { PaidGate } from '../../../ui/PaidGate';
import { SettingRow } from '../../controls/SettingRow';
import { SmallButton } from '../../controls/SmallButton';

/** Sync status and "Sync now" for Pro; the pitch for the free plan. */
export function SyncRow() {
  return (
    <PaidGate feature="sync">
      <SyncStatusRow />
    </PaidGate>
  );
}

function SyncStatusRow() {
  const t = useT();
  const locale = useDateLocale();
  const status = useSyncStore((s) => s.status);
  const lastSyncedAt = useSyncStore((s) => s.lastSyncedAt);
  const error = useSyncStore((s) => s.error);
  const since = lastSyncedAt ? formatDistanceToNow(parseISO(lastSyncedAt), { addSuffix: true, locale }) : null;
  const hint =
    status === 'syncing'
      ? t('Syncing…')
      : error
        ? t(error)
        : since
          ? t('Last synced {time}').replace('{time}', since)
          : t('Your tasks, labels and settings on every device.');

  return (
    <SettingRow label={t('Sync')} hint={hint} hintDanger={status === 'error'}>
      <SmallButton onClick={() => void useSyncStore.getState().syncNow()} disabled={status === 'syncing'}>
        {t('Sync now')}
      </SmallButton>
    </SettingRow>
  );
}
