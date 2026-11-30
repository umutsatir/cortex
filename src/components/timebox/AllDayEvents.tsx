import { useT } from '../../hooks/useT';
import type { ColoredDayEvent } from '../../hooks/useDayEvents';
import { eventHatch } from '../ui/eventStyle';

/** All-day calendar events above the grid; renders nothing on days without any. */
export function AllDayEvents({ events }: { events: ColoredDayEvent[] }) {
  const t = useT();
  if (events.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1 px-3 py-2 flex-shrink-0 max-h-[76px] overflow-y-auto border-b border-[var(--border)]">
      {events.map((ev) => (
        <span
          key={ev.key}
          title={ev.title || t('(No title)')}
          className="max-w-full truncate px-1.5 py-0.5 text-[11px] font-medium rounded-[var(--radius-xs)] text-[var(--ink)]"
          style={eventHatch(ev.color)}
        >
          {ev.title || t('(No title)')}
        </span>
      ))}
    </div>
  );
}
