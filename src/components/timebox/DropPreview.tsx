import { useDndContext } from '@dnd-kit/core';
import { useTaskStore } from '../../store/taskStore';
import { HOUR_PX, LABEL_W, timeToOffset } from '../../lib/time';
import { previewMinutes } from '../../lib/timeboxLayout';

/** Dashed outline of where a dragged task would land in the timebox. */
export function DropPreview() {
  const { active, over } = useDndContext();
  const allTasks = useTaskStore((s) => s.tasks);

  if (!active || !over) return null;
  const overId = String(over.id);
  if (!overId.startsWith('timebox__')) return null;

  const slotTime = overId.slice(9);
  const rawId = String(active.id);
  const taskId = rawId.startsWith('tb::') ? rawId.slice(4) : rawId;
  const task = allTasks.find((t) => t.id === taskId);

  const top = timeToOffset(slotTime);
  const height = (previewMinutes(task) / 60) * HOUR_PX;

  return (
    <div
      className="absolute pointer-events-none z-20 rounded-[var(--radius-sm)] bg-[var(--accent-soft)]"
      style={{
        top,
        left: LABEL_W + 4,
        right: 4,
        height,
        border: '1.5px dashed var(--accent)',
      }}
    />
  );
}
