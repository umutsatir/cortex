import { useState } from 'react';
import { useTaskStore } from '../store/taskStore';
import { formatDuration, parseDuration } from '../lib/format';
import type { Task } from '../types';

function estimateText(task: Task) {
  return task.estimated_minutes ? formatDuration(task.estimated_minutes) : '';
}

/**
 * Local editing state of the task detail panel: draft title, notes and estimate (saved on
 * blur/Enter) and the label picker's anchor. It resets when another task is shown, but
 * survives the panel closing and reopening on the same task.
 */
export function useTaskDetailState(task: Task | null) {
  const updateTask = useTaskStore((s) => s.updateTask);
  const [shownId, setShownId] = useState(task?.id);
  const [title, setTitle] = useState(task?.title ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [estimate, setEstimate] = useState(task ? estimateText(task) : '');
  const [labelAnchor, setLabelAnchor] = useState<HTMLElement | null>(null);

  // Reset during render rather than in an effect, so a new task never paints with old drafts.
  if (task?.id !== shownId) {
    setShownId(task?.id);
    if (task) {
      setTitle(task.title);
      setNotes(task.notes ?? '');
      setEstimate(estimateText(task));
    }
    setLabelAnchor(null);
  }

  function saveTitle() {
    if (!task) return;
    const trimmed = title.trim();
    if (trimmed && trimmed !== task.title) updateTask(task.id, { title: trimmed });
  }

  function saveNotes() {
    if (!task) return;
    const val = notes.trim() || null;
    if (val !== task.notes) updateTask(task.id, { notes: val });
  }

  function saveEstimate() {
    if (!task) return;
    const mins = estimate ? parseDuration(estimate) : null;
    if (mins !== task.estimated_minutes) updateTask(task.id, { estimated_minutes: mins });
    setEstimate(mins ? formatDuration(mins) : '');
  }

  return {
    title,
    setTitle,
    saveTitle,
    notes,
    setNotes,
    saveNotes,
    estimate,
    setEstimate,
    saveEstimate,
    labelAnchor,
    setLabelAnchor,
  };
}
