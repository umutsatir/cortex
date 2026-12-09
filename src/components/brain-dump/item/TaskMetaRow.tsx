import { useT } from '../../../hooks/useT';
import { useGeneralStore } from '../../../store/generalStore';
import { describeRecurrence } from '../../../lib/recurrence';
import { CheckIcon, RepeatIcon } from '../../ui/icons';
import type { Label } from '../../../store/labelStore';
import type { Task } from '../../../types';
import { DueBadge } from './DueBadge';
import { PriorityFlag } from './PriorityFlag';

interface Props {
  task: Task;
  label: Label | null;
  /** Hovered and not being dragged: the row fades out for the quick actions. */
  active: boolean;
  auto: boolean;
  dateHint?: string;
  /** Checklist steps done / total; null without a checklist. */
  checklist: { done: number; total: number } | null;
}

/** Day, label, priority, due date, auto-placement and repeat badges under the title. */
export function TaskMetaRow({ task, label, active, auto, dateHint, checklist }: Props) {
  const t = useT();
  const language = useGeneralStore((s) => s.language);
  return (
    <div
      className="[grid-area:1/1] flex items-center gap-2 pt-1 flex-wrap transition-[opacity,translate] duration-150"
      style={{
        opacity: active ? 0 : 1,
        translate: active ? '0 2px' : '0 0',
        pointerEvents: active ? 'none' : undefined,
      }}
      aria-hidden={active}
    >
      {dateHint && <span className="text-[11px] font-medium text-(--ink-secondary)">{dateHint}</span>}
      {label && (
        <span className="flex items-center gap-1 text-[11px]" style={{ color: label.color }}>
          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: label.color }} />
          {label.name}
        </span>
      )}
      {task.priority && <PriorityFlag priority={task.priority} strokeWidth="1" />}
      {task.due_date && <DueBadge dueDate={task.due_date} />}
      {auto && (
        <span
          className="flex items-center gap-1 text-[11px] font-medium text-(--ink-secondary)"
          title={t('Placed automatically from priority and due date. Drag it to keep it somewhere.')}
        >
          <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
            <path d="M8 1.5l1.6 4.9L14.5 8l-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" fill="currentColor" />
          </svg>
          {t('Auto')}
        </span>
      )}
      {checklist && (
        <span
          className="flex items-center gap-1 text-[11px] tabular-nums text-(--ink-secondary)"
          title={t('{done} of {total} steps done')
            .replace('{done}', String(checklist.done))
            .replace('{total}', String(checklist.total))}
        >
          <CheckIcon color="currentColor" size={9} />
          {checklist.done}/{checklist.total}
        </span>
      )}
      {task.recurrence && (
        <span
          className="flex items-center text-(--ink-secondary)"
          title={describeRecurrence(task.recurrence, language)}
        >
          <RepeatIcon size={11} />
        </span>
      )}
    </div>
  );
}
