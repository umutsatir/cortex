import { format, differenceInCalendarDays } from 'date-fns';
import { useTaskStore } from '../../../store/taskStore';
import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { ATTENTION_COLOR } from '../../../lib/colors';
import type { Task } from '../../../types';
import { DetailRow } from './DetailRow';

export function DueDateRow({ task }: { task: Task }) {
  const t = useT();
  const updateTask = useTaskStore((s) => s.updateTask);
  const dateFormat = useGeneralStore((s) => s.dateFormat);

  const dueDiff = task.due_date ? differenceInCalendarDays(new Date(task.due_date + 'T00:00:00'), new Date()) : null;

  return (
    <DetailRow
      icon={
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <rect x="1.5" y="2.5" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M1.5 5.5h11M5 1v3M9 1v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      }
      label={t('Due date')}
    >
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <div className="relative">
            <span
              className="text-[13px] cursor-pointer"
              style={{ color: task.due_date ? 'var(--text-2)' : 'var(--text-4)' }}
            >
              {task.due_date ? format(new Date(task.due_date + 'T00:00:00'), dateFormat) : t('Set date')}
            </span>
            <input
              type="date"
              value={task.due_date ?? ''}
              onChange={(e) => updateTask(task.id, { due_date: e.target.value || null })}
              className="absolute inset-0 opacity-0 cursor-pointer w-full"
              style={{ colorScheme: 'auto' }}
            />
          </div>
          {task.due_date && (
            <button
              onClick={() => updateTask(task.id, { due_date: null })}
              className="flex items-center justify-center w-4 h-4 rounded transition-colors"
              style={{ color: 'var(--text-5)' }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-3)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-5)';
              }}
            >
              <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                <path d="M1 1l6 6M7 1L1 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </button>
          )}
          {dueDiff !== null && (
            <span
              className="text-[11px]"
              style={{ color: dueDiff < 0 ? 'var(--danger)' : dueDiff <= 2 ? ATTENTION_COLOR : 'var(--text-4)' }}
            >
              {dueDiff < 0
                ? t('{n}d overdue').replace('{n}', String(Math.abs(dueDiff)))
                : dueDiff === 0
                  ? t('Today')
                  : t('in {n}d').replace('{n}', String(dueDiff))}
            </span>
          )}
        </div>
        {task.recurrence && task.due_date && (
          <span className="text-[11px]" style={{ color: 'var(--text-4)' }}>
            {t('Repeating stops after this date')}
          </span>
        )}
      </div>
    </DetailRow>
  );
}
