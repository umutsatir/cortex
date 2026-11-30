import { useTaskStore } from '../../../store/taskStore';
import { deleteWithUndo } from '../../../lib/actions';
import { useT } from '../../../hooks/useT';
import { CheckIcon } from '../../ui/icons';
import type { Task } from '../../../types';

interface Props {
  task: Task;
  title: string;
  onTitleChange: (title: string) => void;
  onTitleSave: () => void;
}

/** Checkbox, editable title (saved on blur/Enter) and delete button. */
export function DetailHeader({ task, title, onTitleChange, onTitleSave }: Props) {
  const t = useT();
  return (
    <div className="flex items-start gap-3 px-5 pt-5 pb-4 border-b flex-shrink-0 border-(--border-subtle)">
      <button
        className="flex-shrink-0 mt-1 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors"
        style={{
          borderColor: task.is_completed ? 'var(--accent)' : 'var(--text-5)',
          background: task.is_completed ? 'var(--accent)' : undefined,
        }}
        onClick={() => useTaskStore.getState().toggleComplete(task.id)}
      >
        {task.is_completed && <CheckIcon color="white" />}
      </button>
      <input
        className={`flex-1 text-[15px] font-semibold bg-transparent outline-none leading-snug ${task.is_completed ? 'line-through' : ''}`}
        style={{ color: task.is_completed ? 'var(--text-4)' : 'var(--text-1)' }}
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        onBlur={onTitleSave}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onTitleSave();
            e.currentTarget.blur();
          }
        }}
      />
      <button
        className="flex-shrink-0 p-1 rounded transition-colors"
        style={{ color: 'var(--text-4)' }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.color = 'var(--danger)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.color = 'var(--text-4)';
        }}
        onClick={() => {
          void deleteWithUndo(task.id);
        }}
        title={t('Delete')}
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <path
            d="M2 3.5h10M5.5 3.5V2.5h3v1M6 6v4M8 6v4M3 3.5l.7 7.5h6.6l.7-7.5"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
