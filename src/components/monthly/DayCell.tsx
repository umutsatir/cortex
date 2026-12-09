import { useDroppable } from '@dnd-kit/core';
import { useShallow } from 'zustand/react/shallow';
import { format } from 'date-fns';
import { useTaskStore } from '../../store/taskStore';
import { useT } from '../../hooks/useT';
import { useDayEvents } from '../../hooks/useDayEvents';
import { toYmd } from '../../lib/date';
import { DueFlag } from './DueFlag';
import { MonthEventChip } from './MonthEventChip';
import { MonthTaskChip } from './MonthTaskChip';
import { repeatsOnDay } from '../../lib/recurrence';
import { RepeatGhostCard } from '../weekly/RepeatGhostCard';

/** Rows of items a day cell shows before "+N more". */
const MAX_ITEMS = 4;

export function DayCell({ date, inMonth }: { date: Date; inMonth: boolean }) {
  const dateStr = toYmd(date);
  const today = useTaskStore((s) => s.today);
  const selected = useTaskStore((s) => s.timeboxDate === dateStr);
  const tasks = useTaskStore(useShallow((s) => s.tasks.filter((x) => x.scheduled_date === dateStr)));
  const due = useTaskStore(
    useShallow((s) => s.tasks.filter((x) => x.due_date === dateStr && x.scheduled_date !== dateStr)),
  );
  // Coming occurrences of repeating tasks; not counted in the day's progress.
  const repeats = useTaskStore(useShallow((s) => repeatsOnDay(s.tasks, dateStr, s.today)));
  const events = useDayEvents(dateStr);
  const { setNodeRef, isOver } = useDroppable({ id: `day__${dateStr}` });
  const t = useT();

  const isToday = dateStr === today;
  const done = tasks.filter((x) => x.is_completed).length;
  // Open tasks first, finished ones last.
  const sorted = [...tasks].sort((a, b) => Number(a.is_completed) - Number(b.is_completed));
  const items: React.ReactNode[] = [
    ...due.map((x) => <DueFlag key={`due-${x.id}`} task={x} today={today} />),
    ...sorted.map((x) => <MonthTaskChip key={x.id} task={x} />),
    ...repeats.map((x) => <RepeatGhostCard key={`${x.id}@${dateStr}`} task={x} compact />),
    ...events.map((ev) => <MonthEventChip key={ev.key} event={ev} />),
  ];
  const shown = items.slice(0, MAX_ITEMS);
  const hidden = items.length - shown.length;

  const openWeek = () => {
    const s = useTaskStore.getState();
    s.goToDate(dateStr);
    s.setView('main');
  };

  return (
    <div
      ref={setNodeRef}
      onClick={() => useTaskStore.setState({ timeboxDate: dateStr })}
      onDoubleClick={openWeek}
      title={t('Double-click to open the week')}
      className="relative flex flex-col min-w-0 min-h-0 px-1.5 pt-1.5 pb-1 cursor-default transition-[background-color,box-shadow] duration-200"
      style={{
        background: isOver
          ? 'var(--accent-soft)'
          : isToday
            ? 'color-mix(in srgb, var(--accent-soft) 55%, var(--surface))'
            : inMonth
              ? 'var(--surface)'
              : 'var(--surface-sunken)',
        boxShadow: isOver
          ? 'inset 0 0 0 1.5px var(--accent)'
          : selected
            ? 'inset 0 0 0 1.5px var(--accent-line)'
            : undefined,
      }}
    >
      <div className="flex items-center gap-1 mb-1 px-0.5 flex-shrink-0">
        <span
          className="min-w-6 h-6 px-1 rounded-full flex items-center justify-center text-[12px] font-semibold tabular-nums transition-colors duration-200"
          style={{
            background: isToday ? 'var(--accent-strong)' : 'transparent',
            color: isToday ? 'var(--on-accent)' : inMonth ? 'var(--ink)' : 'var(--ink-muted)',
          }}
        >
          {format(date, 'd')}
        </span>
        {tasks.length > 0 && (
          <span
            className="ml-auto text-[10px] font-medium tabular-nums"
            style={{ color: done === tasks.length ? 'var(--accent-hover)' : 'var(--ink-secondary)' }}
          >
            {done}/{tasks.length}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-0.5 min-h-0 overflow-hidden" style={{ opacity: inMonth ? 1 : 0.6 }}>
        {shown}
        {hidden > 0 && (
          <button
            className="cx-press self-start h-5 px-1.5 text-[11px] font-medium hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] rounded-[var(--radius-xs)]"
            // Inline on purpose: it wins over the hover colour class, as it always has.
            style={{ color: 'var(--ink-secondary)' }}
            onClick={(e) => {
              e.stopPropagation();
              openWeek();
            }}
          >
            +{hidden} {t('more')}
          </button>
        )}
      </div>
      {/* Done progress along the bottom edge */}
      {tasks.length > 0 && (
        <div className="absolute left-0 right-0 bottom-0 h-[2px]">
          <div
            className="h-full transition-[width] duration-500 ease-[cubic-bezier(.2,.7,.2,1)] bg-[var(--accent)] opacity-70"
            style={{ width: `${(done / tasks.length) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
