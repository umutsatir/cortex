import { format, parseISO } from 'date-fns';
import { useLabelStore } from '../../store/labelStore';
import { useTaskStore } from '../../store/taskStore';
import { useT } from '../../hooks/useT';
import { useDateLocale } from '../../hooks/useDateLocale';
import { moveToNextWeek } from '../../lib/actions';
import type { WeeklyReview } from '../../lib/weeklyReview';
import type { Task } from '../../types';

const MAX_OPEN_ROWS = 6;

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="text-[13px] font-semibold text-(--ink) mb-2">{children}</div>;
}

/** Finished tasks per label as short horizontal bars. */
export function LabelBreakdown({ byLabel }: { byLabel: WeeklyReview['byLabel'] }) {
  const labels = useLabelStore((s) => s.labels);
  const t = useT();
  const max = Math.max(1, ...byLabel.map((l) => l.done));

  return (
    <div>
      <SectionTitle>{t('By label')}</SectionTitle>
      {byLabel.length === 0 && <p className="text-[12px] text-(--ink-secondary)">{t('Nothing finished yet.')}</p>}
      <div className="flex flex-col gap-2">
        {byLabel.map(({ label, done }) => {
          const found = labels.find((l) => l.id === label);
          const color = found?.color ?? 'var(--border-strong)';
          return (
            <div key={label ?? 'none'} className="flex items-center gap-2 text-[12px]">
              <span className="w-24 truncate text-(--ink-secondary)">{found?.name ?? t('No label')}</span>
              <div className="flex-1 h-2 rounded-full bg-(--surface-sunken) overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(done / max) * 100}%`, background: color }} />
              </div>
              <span className="w-6 text-right tabular-nums text-(--ink)">{done}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** What's still open this week, with one button to carry it all over. */
export function OpenTasks({ open }: { open: Task[] }) {
  const t = useT();
  const locale = useDateLocale();
  const rest = open.length - MAX_OPEN_ROWS;

  return (
    <div>
      <SectionTitle>{t('Still open')}</SectionTitle>
      {open.length === 0 && <p className="text-[12px] text-(--ink-secondary)">{t('Nothing left open. Nice!')}</p>}
      <div className="flex flex-col gap-1">
        {open.slice(0, MAX_OPEN_ROWS).map((x) => (
          <div key={x.id} className="flex items-center gap-2 text-[12px]">
            <span className="w-2 h-2 flex-shrink-0 rounded-full border border-(--border-strong)" />
            <span className="flex-1 truncate text-(--ink)">{x.title}</span>
            <span className="flex-shrink-0 text-(--ink-secondary)">
              {format(parseISO(x.scheduled_date!), 'EEE', { locale })}
            </span>
          </div>
        ))}
        {rest > 0 && (
          <span className="text-[12px] text-(--ink-secondary)">{t('+{n} more').replace('{n}', String(rest))}</span>
        )}
      </div>
      {open.length > 0 && (
        <button
          className="cx-press mt-2.5 text-[12px] font-medium px-2.5 py-1 -ml-2.5 rounded-(--radius-sm) text-(--accent-hover) hover:bg-(--surface-hover)"
          title={t('Each task moves to the same day next week.')}
          onClick={() => {
            void moveToNextWeek(open.map((x) => x.id));
          }}
        >
          {t('Move all to next week')}
        </button>
      )}
    </div>
  );
}

/** Next week at a glance: tasks per day and deadlines, with a jump to plan it. */
export function NextWeek({ next, onPlan }: { next: WeeklyReview['next']; onPlan: () => void }) {
  const t = useT();
  const locale = useDateLocale();

  function plan() {
    const s = useTaskStore.getState();
    s.setView('main');
    s.goToDate(next.days[0].date);
    onPlan();
  }

  return (
    <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-semibold text-(--ink)">{t('Next week')}</span>
        <button
          className="cx-press text-[12px] font-medium px-3 py-1.5 rounded-(--radius-sm) bg-(--accent) text-white hover:bg-(--accent-hover)"
          onClick={plan}
        >
          {t('Plan next week')} →
        </button>
      </div>
      <div className="flex gap-1.5">
        {next.days.map((d) => (
          <div
            key={d.date}
            className="flex-1 py-2 text-center bg-(--surface-sunken) rounded-(--radius-sm)"
            style={{ border: '1px solid var(--border)' }}
          >
            <div className="text-[11px] text-(--ink-secondary)">{format(parseISO(d.date), 'EEE', { locale })}</div>
            <div
              className="mt-0.5 text-[15px] font-semibold tabular-nums"
              style={{ color: d.planned ? 'var(--ink)' : 'var(--ink-muted)' }}
            >
              {d.planned}
            </div>
          </div>
        ))}
      </div>
      {next.deadlines.length > 0 && (
        <div className="mt-3 flex flex-col gap-1">
          <div className="cx-section">{t('Deadlines')}</div>
          {next.deadlines.map((x) => (
            <div key={x.id} className="flex items-center gap-2 text-[12px]">
              <span className="flex-1 truncate text-(--ink)">{x.title}</span>
              <span className="flex-shrink-0 text-(--ink-secondary)">
                {format(parseISO(x.due_date!), 'EEE d MMM', { locale })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
