import { differenceInCalendarDays } from 'date-fns';
import { useT } from '../../../hooks/useT';

export function DueBadge({ dueDate }: { dueDate: string }) {
  const t = useT();
  const diff = differenceInCalendarDays(new Date(dueDate + 'T00:00:00'), new Date());
  let text: string;
  let color: string;
  if (diff < 0)      { text = t('{n}d overdue').replace('{n}', String(Math.abs(diff))); color = 'var(--danger)'; }
  else if (diff === 0) { text = t('Due today');                                       color = 'var(--warn)'; }
  else if (diff <= 2)  { text = t('Due in {n}d').replace('{n}', String(diff));        color = 'var(--warn)'; }
  else                 { text = t('Due in {n} days').replace('{n}', String(diff));    color = 'var(--ink-secondary)'; }
  return (
    <span className="flex items-center gap-1 text-[11px] font-medium tabular-nums" style={{ color }}>
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <rect x="1" y="2" width="8" height="7" rx="1" stroke="currentColor" strokeWidth="1" />
        <path d="M1 4h8M3.5 1v2M6.5 1v2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      </svg>
      {text}
    </span>
  );
}
