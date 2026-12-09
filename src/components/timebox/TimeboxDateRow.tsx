import { format } from 'date-fns';
import { useT } from '../../hooks/useT';
import { useDateLocale } from '../../hooks/useDateLocale';
import { clearTimebox, planMyDay } from '../../lib/actions';
import { IconButton } from '../ui/Toolbar';
import { EraserIcon } from '../ui/icons';

function MagicWandIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M2.5 13.5l7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.5 6.5l1.2-1.2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M12 1.8v2.4M10.8 3h2.4M13.8 7v1.8M12.9 7.9h1.8M6.2 1.5v1.6M5.4 2.3H7"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The day shown in the timebox, with "Plan my day" and (when blocks are open) "Clear". */
export function TimeboxDateRow({
  date,
  day,
  isToday,
  hasOpenBlocks,
}: {
  date: string;
  day: Date;
  isToday: boolean;
  hasOpenBlocks: boolean;
}) {
  const t = useT();
  const locale = useDateLocale();

  return (
    <div className="flex items-center gap-2 px-3.5 py-2.5 flex-shrink-0 border-b border-[var(--border)]">
      <span
        className="min-w-7 h-7 px-1.5 rounded-full flex items-center justify-center text-[13px] font-semibold tabular-nums"
        style={{
          background: isToday ? 'var(--accent-strong)' : 'var(--surface-hover)',
          color: isToday ? 'var(--on-accent)' : 'var(--ink)',
        }}
      >
        {format(day, 'd')}
      </span>
      <span className="text-[14px] font-semibold tracking-[-0.01em] truncate text-[var(--ink)]">
        {format(day, 'EEEE, MMMM', { locale })}
      </span>
      <div className="ml-auto flex items-center gap-0.5 flex-shrink-0">
        <IconButton
          onClick={() => {
            void planMyDay(date);
          }}
          title={t('Plan my day')}
          hint={t(
            'Fills this day’s unscheduled tasks into your free time, between calendar events and within your work hours. Higher priority first, with breaks between tasks.',
          )}
          shortcut="P"
          size={26}
        >
          <MagicWandIcon />
        </IconButton>
        {hasOpenBlocks && (
          <IconButton
            onClick={() => {
              void clearTimebox(date);
            }}
            title={t('Clear timebox')}
            hint={t(
              'Takes every unfinished task off this day’s timebox. The tasks stay on the day, just without a time. ⌘Z brings them back.',
            )}
            shortcut="C"
            size={26}
          >
            <EraserIcon />
          </IconButton>
        )}
      </div>
    </div>
  );
}
