import { useTaskStore } from '../../../store/taskStore';
import { useT } from '../../../hooks/useT';
import { PriorityIcon } from '../../ui/icons';
import { PRIORITY_COLOR, PRIORITY_WASH } from '../../../lib/colors';
import type { Priority, Task } from '../../../types';
import { DetailRow } from './DetailRow';

const PRIORITY_CONFIG: Record<Priority, { labelKey: string; color: string; bg: string }> = {
  low:    { labelKey: 'Low',    color: PRIORITY_COLOR.low,    bg: PRIORITY_WASH.low },
  medium: { labelKey: 'Medium', color: PRIORITY_COLOR.medium, bg: PRIORITY_WASH.medium },
  high:   { labelKey: 'High',   color: 'var(--danger)',       bg: PRIORITY_WASH.high },
};

/** Low / Medium / High chips; pressing the active one clears it. */
export function PriorityRow({ task }: { task: Task }) {
  const t = useT();
  const updateTask = useTaskStore((s) => s.updateTask);
  return (
    <DetailRow
      icon={<PriorityIcon width={11} height={13} stroke="currentColor" strokeWidth="1.3" />}
      label={t('Priority')}
    >
      <div className="flex gap-1.5">
        {(['low', 'medium', 'high'] as Priority[]).map((p) => {
          const cfg = PRIORITY_CONFIG[p];
          const active = task.priority === p;
          return (
            <button
              key={p}
              onClick={() => updateTask(task.id, { priority: active ? null : p })}
              className="px-2 py-0.5 rounded-full text-[11px] font-medium transition-all"
              style={{
                background: active ? cfg.bg : 'var(--surface-2)',
                color: active ? cfg.color : 'var(--text-4)',
                border: `1px solid ${active ? cfg.color + '50' : 'var(--border)'}`,
              }}
            >
              {t(cfg.labelKey)}
            </button>
          );
        })}
      </div>
    </DetailRow>
  );
}
