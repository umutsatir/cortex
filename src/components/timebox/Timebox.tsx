import { isToday, parseISO } from 'date-fns';
import { useShallow } from 'zustand/react/shallow';
import { useTaskStore } from '../../store/taskStore';
import { useDayEvents } from '../../hooks/useDayEvents';
import { TIMEBOX_W } from '../../lib/layout';
import { AllDayEvents } from './AllDayEvents';
import { TimeboxDateRow } from './TimeboxDateRow';
import { TimeboxGrid } from './TimeboxGrid';
import { TimeboxHeader } from './TimeboxHeader';

/** The right-hand panel: one day's time blocks and calendar events. */
export function Timebox() {
  const timeboxDate = useTaskStore((s) => s.timeboxDate);
  const tasks = useTaskStore(
    useShallow((s) => s.tasks.filter((t) => t.timebox_start && t.scheduled_date === timeboxDate)),
  );
  const dayEvents = useDayEvents(timeboxDate);
  const day = parseISO(timeboxDate);
  const isCurToday = isToday(day);

  return (
    <div
      style={{ width: TIMEBOX_W }}
      className="flex-shrink-0 flex flex-col h-full border-l border-[var(--border)] bg-[var(--surface)]"
    >
      <TimeboxHeader date={timeboxDate} isToday={isCurToday} />
      <TimeboxDateRow
        date={timeboxDate}
        day={day}
        isToday={isCurToday}
        hasOpenBlocks={tasks.some((x) => !x.is_completed)}
      />
      <AllDayEvents events={dayEvents.filter((e) => e.allDay)} />
      <TimeboxGrid date={timeboxDate} tasks={tasks} events={dayEvents} />
    </div>
  );
}
