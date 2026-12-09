import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { motion } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from '../../store/taskStore';
import { useLabelStore } from '../../store/labelStore';
import { useSubtaskStore } from '../../store/subtaskStore';
import { checklistProgress } from '../../lib/checklist';
import { LabelPicker } from '../common/LabelPicker';
import { PriorityPicker } from '../common/PriorityPicker';
import type { Task } from '../../types';
import { TaskCheckButton } from './item/TaskCheckButton';
import { TaskTitleRow } from './item/TaskTitleRow';
import { TaskMetaRow } from './item/TaskMetaRow';
import { TaskQuickActions } from './item/TaskQuickActions';

export { TaskDragCard } from './item/TaskDragCard';

interface Props {
  task: Task;
  dragIdPrefix?: string;
  onRemove?: () => void;
  /** Checkbox ring color; quadrants pass their own. */
  checkColor?: string;
  /** Placed by a suggestion (Eisenhower), not by the user. */
  auto?: boolean;
  /** Which day the task is on, when the list mixes days (Eisenhower week / all). */
  dateHint?: string;
}

export function TaskItem({ task, dragIdPrefix = '', onRemove, checkColor, auto = false, dateHint }: Props) {
  const { toggleComplete, updateTask } = useTaskStore(
    useShallow((s) => ({
      toggleComplete: s.toggleComplete,
      updateTask: s.updateTask,
    })),
  );
  const labels = useLabelStore((s) => s.labels);
  const label = labels.find((l) => l.id === task.label) ?? null;
  const checklist = useSubtaskStore(useShallow((s) => checklistProgress(s.subtasks, task.id)));

  const [hovered, setHovered] = useState(false);
  // The button a picker is open from (null = closed); kept in state so render never reads a ref.
  const [labelAnchor, setLabelAnchor] = useState<HTMLElement | null>(null);
  const [priorityAnchor, setPriorityAnchor] = useState<HTMLElement | null>(null);

  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${dragIdPrefix}${task.id}`,
    data: { taskId: task.id },
  });

  // The DragOverlay follows the pointer; the original stays put as a placeholder.
  const active = hovered && !isDragging;

  const hasSubInfo = label || task.due_date || task.priority || task.recurrence || auto || dateHint || checklist;

  return (
    <>
      <motion.div
        ref={setNodeRef}
        layout="position"
        style={{
          background: isDragging
            ? 'var(--accent-soft)'
            : task.is_completed && !active
              ? 'var(--surface-sunken)'
              : 'var(--surface)',
          border: isDragging
            ? '1.5px dashed var(--accent)'
            : `1px solid ${active ? 'var(--border-strong)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-md)',
          boxShadow: isDragging ? 'none' : active ? 'var(--shadow-hover)' : 'var(--shadow-card)',
        }}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.14 } }}
        transition={{ type: 'spring', stiffness: 520, damping: 38, mass: 0.7 }}
        className={`group relative flex items-start gap-2.5 px-3 py-2.5 cursor-grab active:cursor-grabbing select-none touch-none ${isDragging ? '' : 'cx-lift'}`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          if (!labelAnchor && !priorityAnchor) setHovered(false);
        }}
        {...attributes}
        {...listeners}
      >
        <TaskCheckButton
          done={task.is_completed}
          isDragging={isDragging}
          checkColor={checkColor}
          onToggle={() => toggleComplete(task.id)}
        />

        <div className="flex-1 min-w-0" style={{ visibility: isDragging ? 'hidden' : undefined }}>
          <TaskTitleRow task={task} active={active} onRemove={onRemove} />

          {/* Meta row and hover actions share one grid cell and cross-fade; the row
              itself opens with a grid-rows transition, so the card never jumps in size. */}
          <div
            className="grid transition-[grid-template-rows] duration-200 ease-[cubic-bezier(.2,.7,.2,1)]"
            style={{ gridTemplateRows: active || hasSubInfo ? '1fr' : '0fr' }}
          >
            <div className="min-h-0 overflow-hidden grid">
              <TaskMetaRow
                task={task}
                label={label}
                active={active}
                auto={auto}
                dateHint={dateHint}
                checklist={checklist}
              />
              <TaskQuickActions
                label={label}
                priority={task.priority}
                active={active}
                onOpenLabel={setLabelAnchor}
                onOpenPriority={setPriorityAnchor}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {labelAnchor && (
        <LabelPicker
          anchorEl={labelAnchor}
          selectedId={task.label}
          onSelect={(id) => updateTask(task.id, { label: id })}
          onClose={() => {
            setLabelAnchor(null);
            setHovered(false);
          }}
        />
      )}
      {priorityAnchor && (
        <PriorityPicker
          anchorEl={priorityAnchor}
          selected={task.priority}
          onSelect={(p) => updateTask(task.id, { priority: p })}
          onClose={() => {
            setPriorityAnchor(null);
            setHovered(false);
          }}
        />
      )}
    </>
  );
}
