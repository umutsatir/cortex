import { useTaskStore } from '../../../store/taskStore';
import { deleteWithUndo } from '../../../lib/actions';
import { formatEstimate } from '../../../lib/format';
import { useT } from '../../../hooks/useT';
import type { Task } from '../../../types';

interface Props {
  task: Task;
  /** Hovered and not being dragged: the estimate gives way to the remove button. */
  active: boolean;
  onRemove?: () => void;
}

export function TaskTitleRow({ task, active, onRemove }: Props) {
  const t = useT();
  const selectTask = useTaskStore((s) => s.selectTask);
  return (
    <div className="flex items-center justify-between gap-2">
      <span
        className="text-[14px] leading-5 flex-1 min-w-0 break-words transition-colors duration-200 cursor-pointer"
        style={{ color: task.is_completed ? 'var(--ink-secondary)' : 'var(--ink)' }}
        onClick={() => selectTask(task.id)}
      >
        <span
          className="cx-strike box-decoration-clone"
          data-done={task.is_completed}
        >
          {task.title}
        </span>
      </span>
      <span className="relative flex-shrink-0 flex items-center justify-end min-w-[16px] h-5">
        {task.estimated_minutes != null && task.estimated_minutes > 0 && (
          <span
            className="text-[11px] font-medium tabular-nums transition-opacity duration-150 text-(--ink-secondary)"
            style={{ opacity: active ? 0 : 1 }}
          >
            {formatEstimate(task.estimated_minutes)}
          </span>
        )}
        <button
          tabIndex={active ? 0 : -1}
          className="absolute right-0 top-1/2 p-0.5 rounded transition-[color,opacity,rotate,scale] duration-200 hover:rotate-90 hover:text-[var(--danger)]"
          style={{
            color: 'var(--ink-muted)',
            opacity: active ? 1 : 0,
            scale: active ? '1' : '0.6',
            translate: '0 -50%',
            pointerEvents: active ? undefined : 'none',
          }}
          title={t(onRemove ? 'Remove' : 'Delete')}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (onRemove) onRemove();
            else void deleteWithUndo(task.id);
          }}
        >
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </span>
    </div>
  );
}
