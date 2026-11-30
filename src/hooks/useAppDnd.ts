import { useState } from 'react';
import {
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useTaskStore } from '../store/taskStore';
import { taskIdFromDragId } from '../lib/dragId';
import type { Task } from '../types';
import { useDragDrop } from './useDragDrop';

// The slot under the pointer wins; rectangles only when the pointer is between targets.
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : rectIntersection(args);
};

/**
 * The app-wide DndContext wiring: sensors, collision detection, the task shown in the
 * drag overlay, and the drop handling from `useDragDrop`.
 */
export function useAppDnd() {
  const { onDragEnd } = useDragDrop();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    // Small enough to feel immediate, large enough that a click still opens the task.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  function onDragStart(event: DragStartEvent) {
    document.body.classList.add('cx-dragging');
    window.getSelection()?.removeAllRanges();
    const taskId = taskIdFromDragId(event.active.id as string);
    setActiveTask(useTaskStore.getState().tasks.find((t) => t.id === taskId) ?? null);
  }

  function endDragUi() {
    document.body.classList.remove('cx-dragging');
    setActiveTask(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    endDragUi();
    onDragEnd(event);
  }

  return {
    activeTask,
    contextProps: {
      sensors,
      collisionDetection,
      onDragStart,
      onDragEnd: handleDragEnd,
      onDragCancel: endDragUi,
    },
  };
}
