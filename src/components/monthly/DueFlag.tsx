import { useTaskStore } from '../../store/taskStore';
import { useT } from '../../hooks/useT';
import type { Task } from '../../types';

/** A task whose due date is this day (it may be planned on another day). */
export function DueFlag({ task, today }: { task: Task; today: string }) {
  const selectTask = useTaskStore((s) => s.selectTask);
  const t = useT();
  const overdue = !task.is_completed && task.due_date! < today;
  const color = task.is_completed ? 'var(--ink-muted)' : overdue ? 'var(--danger)' : 'var(--warn)';
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        selectTask(task.id);
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      title={`${t('Due')}: ${task.title}`}
      className="flex items-center gap-1.5 h-5 px-1.5 text-[12px] leading-4 min-w-0 cursor-pointer hover:bg-[var(--surface-hover)] transition-colors duration-150 rounded-[var(--radius-xs)]"
      style={{ color }}
    >
      <svg width="10" height="10" viewBox="0 0 12 12" fill="none" className="flex-shrink-0">
        <path
          d="M2.5 11V1.5M2.5 2h6.5l-1.5 2.25L9 6.5H2.5"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`truncate font-medium ${task.is_completed ? 'line-through' : ''}`}>{task.title}</span>
    </div>
  );
}
