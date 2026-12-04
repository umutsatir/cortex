import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { useTaskStore } from '../../store/taskStore';
import { useGeneralStore } from '../../store/generalStore';
import { useT } from '../../hooks/useT';
import { useDateLocale } from '../../hooks/useDateLocale';
import { formatDuration } from '../../lib/format';
import { computeWeeklyReview, shiftWeek, weekOf } from '../../lib/weeklyReview';
import { Dialog } from '../ui/Dialog';
import { StatTile } from '../ui/StatTile';
import { IconButton } from '../ui/Toolbar';
import { Chevron } from '../ui/icons';
import { DayBarChart } from '../common/DayBarChart';
import { LabelBreakdown, NextWeek, OpenTasks } from './ReviewSections';

interface Props {
  /** First day of the week to show; the current week when left out. */
  week?: string;
  onClose: () => void;
}

/** Looking back on a week (done per day, focus time, labels, what's left) and ahead to the next. */
export function WeeklyReviewDialog({ week: initialWeek, onClose }: Props) {
  const tasks = useTaskStore((s) => s.tasks);
  const today = useTaskStore((s) => s.today);
  const weekStartsOn = useGeneralStore((s) => s.weekStartsOn);
  const t = useT();
  const locale = useDateLocale();
  const thisWeek = weekOf(parseISO(today), weekStartsOn);
  const [week, setWeek] = useState(initialWeek ?? thisWeek);
  const review = useMemo(() => computeWeeklyReview(tasks, week), [tasks, week]);

  const last = review.days[6].date;
  const range = `${format(parseISO(week), 'd MMM', { locale })} – ${format(parseISO(last), 'd MMM', { locale })}`;
  const pct = review.planned ? Math.round((Math.min(review.done, review.planned) / review.planned) * 100) : null;

  const nav = (
    <div className="flex items-center gap-0.5">
      <IconButton size={22} title={t('Previous week')} onClick={() => setWeek(shiftWeek(week, -1))}>
        <Chevron dir="left" />
      </IconButton>
      <span className="text-[13px] tabular-nums text-(--ink-secondary) px-1">{range}</span>
      {/* No reviews of weeks that haven't happened yet. */}
      <div style={{ visibility: week < thisWeek ? 'visible' : 'hidden' }}>
        <IconButton size={22} title={t('Next week')} onClick={() => setWeek(shiftWeek(week, 1))}>
          <Chevron dir="right" />
        </IconButton>
      </div>
    </div>
  );

  return (
    <Dialog title={t('Weekly review')} subtitle={nav} width={640} onClose={onClose}>
      <div className="flex gap-2.5">
        <StatTile
          label={t('Completed')}
          value={`${review.done}`}
          sub={pct === null ? t('Nothing planned') : t('{pct}% of planned').replace('{pct}', String(pct))}
        />
        <StatTile label={t('Focus time')} value={formatDuration(review.focusMinutes)} sub={t('in time blocks')} />
        <StatTile
          label={t('Best day')}
          value={review.bestDay ? format(parseISO(review.bestDay.date), 'EEEE', { locale }) : '—'}
          sub={review.bestDay ? `${review.bestDay.done} ${t('done')}` : undefined}
        />
        <StatTile label={t('Still open')} value={`${review.open.length}`} sub={t('tasks')} />
      </div>

      <div className="mt-5">
        <DayBarChart title={t('Done each day')} days={review.days} highlight={today} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-5">
        <LabelBreakdown byLabel={review.byLabel} />
        <OpenTasks open={review.open} />
      </div>

      <NextWeek next={review.next} onPlan={onClose} />
    </Dialog>
  );
}
