import { useGeneralStore } from '../../store/generalStore';
import { useT } from '../../hooks/useT';
import type { ColoredDayEvent } from '../../hooks/useDayEvents';
import { HOUR_PX, minutesToOffset, minutesToTime } from '../../lib/time';
import { formatTimeStr } from '../../lib/format';
import { eventHatch } from '../ui/eventStyle';

/** A timed calendar event in the grid; `start`/`end` are its clipped span in minutes. */
export function TimeboxEventBlock({
  event: ev,
  start,
  end,
  left,
  width,
}: {
  event: ColoredDayEvent;
  start: number;
  end: number;
  left: number;
  width: number;
}) {
  const timeFormat = useGeneralStore((s) => s.timeFormat);
  const language = useGeneralStore((s) => s.language);
  const t = useT();
  const height = Math.max(((end - start) / 60) * HOUR_PX, 15);
  const range = `${formatTimeStr(minutesToTime(ev.startMin), timeFormat, language)} – ${
    ev.endMin >= 1440
      ? formatTimeStr('00:00', timeFormat, language)
      : formatTimeStr(minutesToTime(ev.endMin), timeFormat, language)
  }`;

  return (
    <div
      title={`${ev.title || t('(No title)')}\n${range}`}
      className="cx-rise-in absolute pointer-events-none z-[2] px-3 py-1.5 overflow-hidden rounded-[var(--radius-md)]"
      style={{
        top: minutesToOffset(start),
        left,
        width,
        height,
        ...eventHatch(ev.color),
      }}
    >
      <div className="text-[13px] font-semibold leading-[18px] truncate text-[var(--ink)]">
        {ev.title || t('(No title)')}
      </div>
      {height > 36 && (
        <div
          className="text-[12px] font-medium leading-4 tabular-nums truncate"
          style={{ color: `color-mix(in srgb, ${ev.color} 70%, var(--ink))` }}
        >
          {range}
        </div>
      )}
    </div>
  );
}
