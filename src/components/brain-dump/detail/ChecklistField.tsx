import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useT } from '../../../hooks/useT';
import { useSubtaskStore } from '../../../store/subtaskStore';
import { checklistOf } from '../../../lib/checklist';
import { addStep } from '../../../lib/actions';
import { PlusIcon } from '../../ui/icons';
import { ChecklistItem } from './ChecklistItem';

/** The task's checklist: its steps and an input that adds one per Enter. */
export function ChecklistField({ taskId }: { taskId: string }) {
  const t = useT();
  const steps = useSubtaskStore(useShallow((s) => checklistOf(s.subtasks, taskId)));
  const [draft, setDraft] = useState('');
  const done = steps.filter((s) => s.is_completed).length;

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[12px] font-medium text-(--text-2)">{t('Checklist')}</span>
        {steps.length > 0 && (
          <span className="text-[11px] tabular-nums text-(--text-4)">
            {done}/{steps.length}
          </span>
        )}
      </div>
      {steps.map((step) => (
        <ChecklistItem key={step.id} step={step} />
      ))}
      <div className="flex items-center gap-2 py-1 text-(--text-4)">
        <PlusIcon size={14} strokeWidth={1.4} className="flex-shrink-0" />
        <input
          className="flex-1 min-w-0 bg-transparent outline-none text-[13px] text-(--text-2) placeholder:text-(--text-4)"
          placeholder={t('Add a step…')}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              addStep(taskId, draft);
              setDraft('');
            }
            if (e.key === 'Escape' && draft) {
              e.stopPropagation();
              setDraft('');
            }
          }}
        />
      </div>
    </div>
  );
}
