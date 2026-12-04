import { useMemo } from 'react';
import { useTaskStore } from '../../store/taskStore';
import { useT } from '../../hooks/useT';
import { formatDuration } from '../../lib/format';
import { computeStats } from '../../lib/stats';
import { accuracyHint, formatAccuracy } from '../../lib/estimateAccuracy';
import { openWeeklyReview } from '../../lib/appEvents';
import { Dialog } from '../ui/Dialog';
import { StatTile } from '../ui/StatTile';
import { DayBarChart } from './DayBarChart';

export function StatsDialog({ onClose }: { onClose: () => void }) {
  const tasks = useTaskStore((s) => s.tasks);
  const today = useTaskStore((s) => s.today);
  const t = useT();
  const stats = useMemo(() => computeStats(tasks, today), [tasks, today]);

  return (
    <Dialog title={t('Stats')} width={560} onClose={onClose}>
      <div className="flex gap-2.5">
        <StatTile
          label={t('Today')}
          value={`${stats.today.done}/${stats.today.planned}`}
          sub={
            stats.today.planned
              ? `${Math.round((stats.today.done / stats.today.planned) * 100)}% ${t('done')}`
              : t('Nothing planned')
          }
        />
        <StatTile
          label={t('Time blocked')}
          value={formatDuration(stats.today.timeboxed)}
          sub={stats.today.estimated ? `${t('Estimated')} ${formatDuration(stats.today.estimated)}` : undefined}
        />
        <StatTile label={t('Streak')} value={`${stats.streak}`} sub={t('days in a row')} />
        <StatTile label={t('Estimates')} value={formatAccuracy(stats.accuracy)} sub={t(accuracyHint(stats.accuracy))} />
      </div>
      <div className="mt-5">
        <DayBarChart title={t('Completed, last 7 days')} days={stats.perDay} highlight={today} />
      </div>
      <div className="mt-4 flex justify-end">
        <button
          className="cx-press text-[12px] font-medium px-2.5 py-1 rounded-(--radius-sm) text-(--accent-hover) hover:bg-(--surface-hover)"
          onClick={() => {
            onClose();
            openWeeklyReview();
          }}
        >
          {t('Weekly review')} →
        </button>
      </div>
    </Dialog>
  );
}
