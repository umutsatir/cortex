import { useGeneralStore } from '../../store/generalStore';
import { useT } from '../../hooks/useT';
import type { ColoredDayEvent } from '../../hooks/useDayEvents';
import { minutesToTime } from '../../lib/time';
import { formatTimeStr } from '../../lib/format';
import { eventHatch } from '../ui/eventStyle';

/** A calendar event in a month cell; timed events lead with their start time. */
export function MonthEventChip({ event }: { event: ColoredDayEvent }) {
  const timeFormat = useGeneralStore((s) => s.timeFormat);
  const language = useGeneralStore((s) => s.language);
  const t = useT();
  const time =
    event.allDay || event.continuesBefore ? null : formatTimeStr(minutesToTime(event.startMin), timeFormat, language);
  return (
    <div
      title={event.title || t('(No title)')}
      className="flex items-center gap-1 h-5 px-1.5 text-[11px] leading-4 min-w-0 rounded-[var(--radius-xs)]"
      style={eventHatch(event.color)}
    >
      {time && (
        <span
          className="flex-shrink-0 font-medium tabular-nums"
          style={{ color: `color-mix(in srgb, ${event.color} 70%, var(--ink))` }}
        >
          {time}
        </span>
      )}
      <span className="truncate text-[var(--ink-body)]">{event.title || t('(No title)')}</span>
    </div>
  );
}
