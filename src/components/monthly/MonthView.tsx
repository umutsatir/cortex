import { motion } from 'framer-motion';
import {
  addDays, differenceInCalendarDays, endOfMonth, format, parseISO, startOfMonth, startOfWeek,
} from 'date-fns';
import { useTaskStore } from '../../store/taskStore';
import { useGeneralStore } from '../../store/generalStore';
import { useDateLocale } from '../../hooks/useDateLocale';
import { useChangeDirection } from '../../hooks/useChangeDirection';
import { MonthNav } from './MonthNav';
import { DayCell } from './DayCell';

export function MonthView() {
  const monthCursor = useTaskStore((s) => s.monthCursor);
  const weekStartsOn = useGeneralStore((s) => s.weekStartsOn);
  const locale = useDateLocale();

  // Slide in from the side we're moving towards.
  const dir = useChangeDirection(monthCursor);

  const first = parseISO(`${monthCursor}-01`);
  const gridStart = startOfWeek(startOfMonth(first), { weekStartsOn });
  const weeks = Math.ceil((differenceInCalendarDays(endOfMonth(first), gridStart) + 1) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));

  return (
    <div className="flex flex-col flex-1 min-w-0 bg-[var(--surface)]">
      <MonthNav />
      <div className="flex-1 min-h-0 p-4 flex flex-col">
        <div className="grid grid-cols-7 flex-shrink-0 pb-1.5">
          {days.slice(0, 7).map((d) => (
            <div key={d.toISOString()} className="text-center text-[12px] font-medium text-[var(--ink-secondary)]">
              {format(d, 'EEE', { locale })}
            </div>
          ))}
        </div>
        <motion.div
          key={monthCursor}
          initial={{ opacity: 0, x: dir * 28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 40 }}
          className="flex-1 min-h-0 grid grid-cols-7 gap-px overflow-hidden bg-[var(--border)] border border-[var(--border)] rounded-[var(--radius-lg)]"
          style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}
        >
          {days.map((d) => (
            <DayCell key={d.toISOString()} date={d} inMonth={format(d, 'yyyy-MM') === monthCursor} />
          ))}
        </motion.div>
      </div>
    </div>
  );
}
