import { useTaskStore } from '../../../store/taskStore';
import { useT } from '../../../hooks/useT';
import { todayYmd } from '../../../lib/date';
import { RepeatIcon } from '../../ui/icons';
import type { Recurrence, Task } from '../../../types';
import { DetailRow } from './DetailRow';

export function RepeatRow({ task }: { task: Task }) {
  const t = useT();
  const updateTask = useTaskStore((s) => s.updateTask);
  return (
    <DetailRow icon={<RepeatIcon size={13} strokeWidth={0.9} />} label={t('Repeat')}>
      <div className="flex gap-1.5 flex-wrap">
        {([null, 'daily', 'weekdays', 'weekly'] as (Recurrence | null)[]).map((r) => {
          const active = task.recurrence === r;
          return (
            <button
              key={r ?? 'none'}
              onClick={() =>
                updateTask(task.id, {
                  recurrence: r,
                  // A repeating task needs a day to start from.
                  ...(r && !task.scheduled_date ? { scheduled_date: todayYmd() } : {}),
                })
              }
              className="cx-press px-2 py-0.5 rounded-full text-[11px] font-medium"
              style={{
                background: active ? 'var(--accent-soft)' : 'var(--surface-2)',
                color: active ? 'var(--accent-hover)' : 'var(--text-4)',
                border: `1px solid ${active ? 'var(--accent-line)' : 'var(--border)'}`,
              }}
            >
              {t(r === null ? 'Never' : r === 'daily' ? 'Every day' : r === 'weekdays' ? 'Weekdays' : 'Every week')}
            </button>
          );
        })}
      </div>
    </DetailRow>
  );
}
