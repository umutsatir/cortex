import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from '../../store/taskStore';
import { useIntegrationStore } from '../../store/integrationStore';
import { useT } from '../../hooks/useT';
import { IconButton, PillButton, Toolbar } from '../ui/Toolbar';
import { Chevron, RefreshIcon } from '../ui/icons';

/** Timebox toolbar: calendar refresh and previous / today / next day. */
export function TimeboxHeader({ date, isToday }: { date: string; isToday: boolean }) {
  const navigateTimeboxDate = useTaskStore((s) => s.navigateTimeboxDate);
  const { hasAccounts, calLoading, calIssue, ensureEvents } = useIntegrationStore(
    useShallow((s) => ({
      hasAccounts: s.accounts.length > 0,
      calLoading: s.loading > 0,
      calIssue: s.accounts.find((a) => a.status !== 'ok') ?? null,
      ensureEvents: s.ensureEvents,
    })),
  );
  const t = useT();

  return (
    <Toolbar paddingLeft={14} paddingRight={10}>
      <span className="cx-section">{t('Timebox')}</span>

      <div className="flex items-center gap-0.5 ml-auto">
        {hasAccounts && (
          <IconButton
            onClick={() => ensureEvents(date, { force: true })}
            title={calIssue ? calIssue.label : t('Refresh calendars')}
            hint={
              calIssue ? (calIssue.error ?? undefined) : t('Fetch the latest events from your connected calendars.')
            }
            tone={calIssue ? 'var(--warn)' : undefined}
            size={26}
          >
            <RefreshIcon size={13} className={calLoading ? 'animate-spin' : ''} />
          </IconButton>
        )}
        <IconButton onClick={() => navigateTimeboxDate('prev')} size={26} title={t('Previous day')}>
          <Chevron dir="left" />
        </IconButton>
        <PillButton onClick={() => navigateTimeboxDate('today')} active={isToday}>
          {t('Today')}
        </PillButton>
        <IconButton onClick={() => navigateTimeboxDate('next')} size={26} title={t('Next day')}>
          <Chevron dir="right" />
        </IconButton>
      </div>
    </Toolbar>
  );
}
