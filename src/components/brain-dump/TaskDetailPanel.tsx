import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from '../../store/taskStore';
import { useT } from '../../hooks/useT';
import { useLastPresent } from '../../hooks/useLastPresent';
import { useTaskDetailState } from '../../hooks/useTaskDetailState';
import { LabelPicker } from '../common/LabelPicker';
import { DetailHeader } from './detail/DetailHeader';
import { DueDateRow } from './detail/DueDateRow';
import { ListRow } from './detail/ListRow';
import { EstimateRow } from './detail/EstimateRow';
import { PriorityRow } from './detail/PriorityRow';
import { RepeatRow } from './detail/RepeatRow';
import { LabelRow } from './detail/LabelRow';
import { NotesField } from './detail/NotesField';
import { ChecklistField } from './detail/ChecklistField';
import { TimeboxChip } from './detail/TimeboxChip';

export function TaskDetailPanel() {
  const { selectedTaskId, tasks, updateTask, selectTask } = useTaskStore(
    useShallow((s) => ({
      selectedTaskId: s.selectedTaskId,
      tasks: s.tasks,
      updateTask: s.updateTask,
      selectTask: s.selectTask,
    })),
  );
  const t = useT();
  const liveTask = tasks.find((t) => t.id === selectedTaskId) ?? null;
  // Keep the last task on screen while the panel animates out.
  const task = useLastPresent(liveTask);
  const draft = useTaskDetailState(task);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') selectTask(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectTask]);

  if (!task) return null;

  return (
    <AnimatePresence>
      {liveTask && (
        <motion.div
          key="backdrop"
          className="fixed inset-0 z-40"
          style={{ background: 'color-mix(in srgb, var(--ink) 6%, transparent)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={() => selectTask(null)}
        />
      )}
      {liveTask && (
        <motion.div
          key="panel"
          className="fixed right-0 top-0 h-full z-50 w-[360px] flex flex-col"
          style={{
            boxShadow: 'var(--shadow-pop)',
            background: 'var(--surface)',
            borderLeft: '1px solid var(--border)',
          }}
          initial={{ x: 380, opacity: 0.6 }}
          animate={{ x: 0, opacity: 1, transition: { type: 'spring', stiffness: 420, damping: 40 } }}
          exit={{ x: 380, opacity: 0.6, transition: { duration: 0.22, ease: [0.4, 0, 0.6, 1] } }}
        >
          <DetailHeader task={task} title={draft.title} onTitleChange={draft.setTitle} onTitleSave={draft.saveTitle} />

          {/* Fields */}
          <div className="flex-1 overflow-y-auto px-5 py-1">
            <DueDateRow task={task} />
            <ListRow task={task} />
            <EstimateRow value={draft.estimate} onChange={draft.setEstimate} onSave={draft.saveEstimate} />
            <PriorityRow task={task} />
            <RepeatRow task={task} />
            <LabelRow task={task} onOpenPicker={draft.setLabelAnchor} />
            <ChecklistField taskId={task.id} />
            <NotesField value={draft.notes} onChange={draft.setNotes} onSave={draft.saveNotes} />
            {task.timebox_start && task.timebox_end && (
              <TimeboxChip start={task.timebox_start} end={task.timebox_end} />
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-3 border-t flex-shrink-0 border-(--border-subtle)">
            <button
              className="text-[11px] transition-colors"
              style={{ color: 'var(--text-4)' }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-3)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.color = 'var(--text-4)';
              }}
              onClick={() => selectTask(null)}
            >
              {t('Close · Esc')}
            </button>
          </div>
        </motion.div>
      )}

      {liveTask && draft.labelAnchor && (
        <LabelPicker
          anchorEl={draft.labelAnchor}
          selectedId={task.label}
          onSelect={(id) => updateTask(task.id, { label: id })}
          onClose={() => draft.setLabelAnchor(null)}
        />
      )}
    </AnimatePresence>
  );
}
