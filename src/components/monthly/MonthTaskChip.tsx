import { useDraggable } from '@dnd-kit/core';
import { useTaskStore } from '../../store/taskStore';
import { useLabelStore } from '../../store/labelStore';
import { useT } from '../../hooks/useT';
import type { Task } from '../../types';
import { CheckIcon } from '../ui/icons';

/** A task planned on a month cell's day: draggable, with a done toggle. */
export function MonthTaskChip({ task }: { task: Task }) {
  const toggleComplete = useTaskStore((s) => s.toggleComplete);
  const selectTask = useTaskStore((s) => s.selectTask);
  const label = useLabelStore((s) => s.labels.find((l) => l.id === task.label) ?? null);
  const t = useT();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: { taskId: task.id } });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        e.stopPropagation();
        selectTask(task.id);
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      className="group/chip flex items-center gap-1.5 h-5 px-1.5 text-[12px] leading-4 min-w-0 cursor-pointer select-none touch-none transition-colors duration-150 hover:bg-[var(--surface-hover)] rounded-[var(--radius-xs)]"
      style={{ opacity: isDragging ? 0.35 : 1 }}
    >
      <button
        aria-label={t(task.is_completed ? 'Mark as not done' : 'Mark as done')}
        className="w-3 h-3 rounded-full flex-shrink-0 flex items-center justify-center transition-colors"
        style={{
          border: `1.5px solid ${task.is_completed ? 'var(--accent)' : (label?.color ?? 'var(--border-strong)')}`,
          background: task.is_completed ? 'var(--accent)' : undefined,
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          void toggleComplete(task.id);
        }}
      >
        {task.is_completed && <CheckIcon size={6} color="white" strokeWidth={1.6} />}
      </button>
      <span
        className={`truncate ${task.is_completed ? 'line-through' : ''}`}
        style={{ color: task.is_completed ? 'var(--ink-muted)' : 'var(--ink-body)' }}
      >
        {task.title}
      </span>
    </div>
  );
}
