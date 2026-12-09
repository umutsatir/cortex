import { useTaskStore } from '../../store/taskStore';
import { useGeneralStore } from '../../store/generalStore';
import { useLabelStore } from '../../store/labelStore';
import { useT } from '../../hooks/useT';
import { describeRecurrence } from '../../lib/recurrence';
import { RepeatIcon } from '../ui/icons';
import { PriorityFlag } from '../brain-dump/item/PriorityFlag';
import type { Task } from '../../types';

interface Props {
  task: Task;
  /** Month cells use a one-line chip, week columns a card. */
  compact?: boolean;
}

/**
 * A coming occurrence of a repeating task, worked out from its rule and not stored: faded,
 * not draggable or checkable. Clicking opens the task itself, whose changes apply to every one.
 */
export function RepeatGhostCard({ task, compact = false }: Props) {
  const t = useT();
  const language = useGeneralStore((s) => s.language);
  const selectTask = useTaskStore((s) => s.selectTask);
  const label = useLabelStore((s) => s.labels.find((l) => l.id === task.label) ?? null);
  const title = task.recurrence
    ? `${t('Upcoming repeat')} · ${describeRecurrence(task.recurrence, language)}`
    : t('Upcoming repeat');

  return (
    <button
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        selectTask(task.id);
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      className={`flex flex-col min-w-0 w-full text-left border border-dashed border-(--border-strong) opacity-80 hover:opacity-100 transition-opacity text-(--ink-secondary) ${
        compact ? 'h-5 px-1.5 justify-center rounded-(--radius-xs)' : 'px-3 py-2 gap-1 rounded-(--radius-md)'
      }`}
    >
      <span className={`flex items-center gap-1.5 min-w-0 w-full ${compact ? 'text-[12px]' : 'text-[13px]'}`}>
        <span className="flex-shrink-0">
          <RepeatIcon size={compact ? 9 : 11} />
        </span>
        <span className="truncate text-(--ink-body)">{task.title}</span>
        {compact && task.priority && (
          <span className="flex-shrink-0 ml-auto">
            <PriorityFlag priority={task.priority} strokeWidth="1" />
          </span>
        )}
      </span>
      {/* Same details as the task's own card: label and priority. */}
      {!compact && (label || task.priority) && (
        <span className="flex items-center gap-2 pl-[17px]">
          {label && (
            <span className="flex items-center gap-1 text-[11px] min-w-0" style={{ color: label.color }}>
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: label.color }} />
              <span className="truncate">{label.name}</span>
            </span>
          )}
          {task.priority && <PriorityFlag priority={task.priority} strokeWidth="1" />}
        </span>
      )}
    </button>
  );
}
