import { useState } from 'react';
import { useT } from '../../../hooks/useT';
import { deleteStep, renameStep, toggleStep } from '../../../lib/actions';
import { CheckIcon, CloseIcon } from '../../ui/icons';
import type { Subtask } from '../../../types';

/** One checklist step: check box, editable title, remove button on hover. */
export function ChecklistItem({ step }: { step: Subtask }) {
  const t = useT();
  const [title, setTitle] = useState(step.title);
  // Follow outside changes (undo, another window) to the saved title.
  const [savedTitle, setSavedTitle] = useState(step.title);
  if (savedTitle !== step.title) {
    setSavedTitle(step.title);
    setTitle(step.title);
  }

  return (
    <div className="group/step flex items-center gap-2 py-1">
      <button
        aria-label={t(step.is_completed ? 'Mark step as not done' : 'Mark step as done')}
        className={`flex-shrink-0 w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border-[1.5px] transition-colors hover:border-(--accent) ${
          step.is_completed ? 'bg-(--accent) border-(--accent)' : 'border-(--border-strong)'
        }`}
        onClick={() => toggleStep(step)}
      >
        {step.is_completed && <CheckIcon color="white" size={8} />}
      </button>
      <input
        className={`flex-1 min-w-0 bg-transparent outline-none text-[13px] ${
          step.is_completed ? 'line-through text-(--text-4)' : 'text-(--text-2)'
        }`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => renameStep(step, title)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') {
            // Esc drops the edit here instead of closing the panel.
            e.stopPropagation();
            setTitle(step.title);
          }
        }}
      />
      <button
        title={t('Remove step')}
        aria-label={t('Remove step')}
        className="flex-shrink-0 p-1 rounded-(--radius-sm) opacity-0 group-hover/step:opacity-100 focus:opacity-100 transition-opacity text-(--text-4) hover:text-(--text-2)"
        onClick={() => deleteStep(step)}
      >
        <CloseIcon size={10} />
      </button>
    </div>
  );
}
