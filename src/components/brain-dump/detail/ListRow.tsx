import { format } from 'date-fns';
import { useT } from '../../../hooks/useT';
import type { Task } from '../../../types';
import { DetailRow } from './DetailRow';

/** Which list the task is in: its scheduled day, or the Brain Dump. */
export function ListRow({ task }: { task: Task }) {
  const t = useT();
  const listLabel = task.scheduled_date
    ? format(new Date(task.scheduled_date + 'T00:00:00'), 'EEE, MMM d')
    : t('Brain Dump');

  return (
    <DetailRow
      icon={
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="1.5" width="11" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M4.5 4.5h5M4.5 7h5M4.5 9.5h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      }
      label={t('List')}
    >
      <span className="font-medium text-(--accent-hover)">{listLabel}</span>
    </DetailRow>
  );
}
