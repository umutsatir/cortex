import { useShallow } from 'zustand/react/shallow';
import { useIntegrationStore, type CalendarAccount, type Provider } from '../../../../store/integrationStore';
import { useT } from '../../../../hooks/useT';
import { ATTENTION_COLOR } from '../../../../lib/colors';
import { RefreshIcon } from '../../../ui/icons';
import { SmallButton } from '../../controls/SmallButton';
import { Toggle } from '../../controls/Toggle';
import { AppleForm } from './AppleForm';
import { CalendarColorPicker } from './CalendarColorPicker';

const PROVIDER_NAME: Record<Provider, string> = { apple: 'iCloud', google: 'Google' };

/** One connected account: status, refresh/reconnect/disconnect, and its calendars. */
export function AccountCard({ account }: { account: CalendarAccount }) {
  const { disconnect, refreshCalendars, toggleCalendar, setCalendarColor, connectGoogle, connecting } =
    useIntegrationStore(
      useShallow((s) => ({
        disconnect: s.disconnect,
        refreshCalendars: s.refreshCalendars,
        toggleCalendar: s.toggleCalendar,
        setCalendarColor: s.setCalendarColor,
        connectGoogle: s.connectGoogle,
        connecting: s.connecting,
      })),
    );
  const t = useT();
  const needsReauth = account.status === 'needs_reauth';

  return (
    <div className="flex flex-col rounded-xl border px-3 py-2 border-(--border)">
      <div className="flex items-center gap-2 py-1.5">
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium truncate text-(--text-1)">
            <span className="text-(--text-4)">{PROVIDER_NAME[account.provider]} · </span>
            {account.label}
          </div>
          <div
            className="text-[11px] mt-0.5"
            style={{ color: account.status === 'ok' ? 'var(--text-4)' : ATTENTION_COLOR }}
          >
            {needsReauth
              ? t('Access expired — reconnect to keep seeing events')
              : account.status === 'error'
                ? account.error
                : t('Connected — events shown in Timebox')}
          </div>
        </div>
        {!needsReauth && (
          <button
            onClick={() => refreshCalendars(account.id)}
            title={t('Refresh calendar list')}
            className="w-7 h-7 flex items-center justify-center rounded-lg flex-shrink-0 text-(--text-4)"
          >
            <RefreshIcon />
          </button>
        )}
        {needsReauth && account.provider === 'google' && (
          <SmallButton primary onClick={connectGoogle} disabled={connecting !== null}>
            {t('Reconnect')}
          </SmallButton>
        )}
        <SmallButton onClick={() => disconnect(account.id)}>{t('Disconnect')}</SmallButton>
      </div>

      {needsReauth && account.provider === 'apple' && (
        <div className="py-2 border-t border-(--border-subtle)">
          <AppleForm fixedEmail={account.label} />
        </div>
      )}

      {!needsReauth && account.calendars.length > 0 && (
        <div className="flex flex-col border-t border-(--border-subtle)">
          {account.calendars.map((cal) => (
            <div
              key={cal.id}
              className="flex items-center gap-2 py-2 border-b last:border-b-0 border-(--border-subtle)"
            >
              <CalendarColorPicker color={cal.color} onChange={(c) => setCalendarColor(account.id, cal.id, c)} />
              <span className="text-[13px] flex-1 min-w-0 truncate text-(--text-2)">{cal.name}</span>
              <Toggle on={cal.enabled} onClick={() => toggleCalendar(account.id, cal.id)} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
