import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { MAX_ACCOUNTS, useIntegrationStore, type Provider } from '../../../store/integrationStore';
import { useT } from '../../../hooks/useT';
import { ERROR_COLOR } from '../../../lib/colors';
import { SectionLabel } from '../controls/SectionLabel';
import { SmallButton } from '../controls/SmallButton';
import { AccountCard } from './integrations/AccountCard';
import { AppleForm } from './integrations/AppleForm';

export function IntegrationsSection() {
  const {
    accounts,
    connecting,
    connectError,
    connectErrorFor,
    googleConfigured,
    connectGoogle,
    cancelGoogle,
    checkGoogleConfigured,
    clearConnectError,
  } = useIntegrationStore(
    useShallow((s) => ({
      accounts: s.accounts,
      connecting: s.connecting,
      connectError: s.connectError,
      connectErrorFor: s.connectErrorFor,
      googleConfigured: s.googleConfigured,
      connectGoogle: s.connectGoogle,
      cancelGoogle: s.cancelGoogle,
      checkGoogleConfigured: s.checkGoogleConfigured,
      clearConnectError: s.clearConnectError,
    })),
  );
  const [adding, setAdding] = useState<Provider | null>(null);
  const t = useT();
  const atLimit = accounts.length >= MAX_ACCOUNTS;

  useEffect(() => {
    checkGoogleConfigured();
  }, [checkGoogleConfigured]);
  useEffect(() => () => clearConnectError(), [clearConnectError]);

  return (
    <div className="flex flex-col gap-4">
      {accounts.length > 0 && (
        <div className="flex flex-col gap-2">
          <SectionLabel>{t('Calendars')}</SectionLabel>
          {accounts.map((a) => (
            <AccountCard key={a.id} account={a} />
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <SectionLabel>{t('Add calendar account')}</SectionLabel>
        <div className="flex gap-2">
          <SmallButton
            onClick={() => {
              clearConnectError();
              setAdding(adding === 'apple' ? null : 'apple');
            }}
            disabled={atLimit}
          >
            + iCloud Calendar
          </SmallButton>
          <SmallButton
            onClick={() => {
              clearConnectError();
              setAdding(null);
              connectGoogle();
            }}
            disabled={connecting !== null || googleConfigured === false || atLimit}
          >
            + Google Calendar
          </SmallButton>
        </div>

        {atLimit && <p className="text-[11px] text-(--text-4)">{t('You can connect up to 6 calendar accounts.')}</p>}

        {googleConfigured === false && (
          <p className="text-[11px] text-(--text-4)">{t('Google Calendar is not configured in this build.')}</p>
        )}

        {connecting === 'google' && (
          <div className="flex items-center justify-between gap-2 text-[12px] text-(--text-3)">
            <span>{t('Waiting for Google sign-in in your browser…')}</span>
            <SmallButton onClick={cancelGoogle}>{t('Cancel')}</SmallButton>
          </div>
        )}

        {adding === 'apple' && !atLimit && <AppleForm onDone={() => setAdding(null)} />}

        {connectError && connectErrorFor === 'google' && (
          <p className="text-[11px]" style={{ color: ERROR_COLOR }}>
            {t(connectError)}
          </p>
        )}
      </div>
    </div>
  );
}
