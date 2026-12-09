import { useState } from 'react';
import { useAccountStore } from '../../../store/accountStore';
import { useAccountAction } from '../../../hooks/useAccountAction';
import { useT } from '../../../hooks/useT';
import { SettingRow } from '../controls/SettingRow';
import { SmallButton } from '../controls/SmallButton';
import { SignInForm } from './account/SignInForm';
import { SyncRow } from './account/SyncRow';

/** The Cortex account: only needed for paid features, so the free app never asks for it. */
export function AccountSection() {
  const t = useT();
  const status = useAccountStore((s) => s.status);

  if (status === 'unavailable') {
    return (
      <SettingRow label={t('Account')} hint={t('Accounts aren’t available in this build.')}>
        {null}
      </SettingRow>
    );
  }
  if (status === 'loading') {
    return (
      <SettingRow label={t('Account')} hint={t('Loading…')}>
        {null}
      </SettingRow>
    );
  }
  if (status === 'signed-in') return <SignedIn />;
  return (
    <div>
      <p className="text-[12px] text-(--text-3) py-2">
        {t('An account is only needed for Cortex Pro. Everything else works without one.')}
      </p>
      <SignInForm />
    </div>
  );
}

function SignedIn() {
  const t = useT();
  const email = useAccountStore((s) => s.email);
  const { busy, run } = useAccountAction();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div>
      <SyncRow />
      <SettingRow label={t('Signed in')} hint={email ?? ''}>
        <SmallButton
          onClick={() => void run('sign-out', () => useAccountStore.getState().signOut())}
          disabled={busy !== null}
        >
          {t('Sign out')}
        </SmallButton>
      </SettingRow>
      <SettingRow
        label={t('Delete account')}
        hint={t('Deletes your account on our servers. Your tasks on this Mac stay.')}
        hintDanger={confirmDelete}
      >
        {confirmDelete ? (
          <div className="flex gap-2">
            <SmallButton onClick={() => setConfirmDelete(false)} disabled={busy !== null}>
              {t('Cancel')}
            </SmallButton>
            <button
              onClick={() => void run('delete', () => useAccountStore.getState().deleteAccount())}
              disabled={busy !== null}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium bg-(--danger) text-white disabled:opacity-50"
            >
              {busy === 'delete' ? t('Deleting…') : t('Delete for good')}
            </button>
          </div>
        ) : (
          <SmallButton onClick={() => setConfirmDelete(true)}>{t('Delete…')}</SmallButton>
        )}
      </SettingRow>
    </div>
  );
}
