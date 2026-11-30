import { useDroppable } from '@dnd-kit/core';
import { HOUR_PX, LABEL_W, START_HOUR, pad2 } from '../../lib/time';
import { formatHour } from '../../lib/format';

/** A 15-minute drop target; the last one in an hour draws the hour line. */
function QuarterSlot({ timeStr, isHour }: { timeStr: string; isHour: boolean }) {
  const { setNodeRef } = useDroppable({ id: `timebox__${timeStr}` });
  return (
    <div
      ref={setNodeRef}
      style={{
        height: `${HOUR_PX / 4}px`,
        borderBottom: isHour
          ? '1px solid var(--border)'
          : '1px solid transparent',
      }}
    />
  );
}

/** One hour of the grid: its label and four quarter-hour drop slots. */
export function HourRow({ hour, timeFormat, lang }: { hour: number; timeFormat: '12h' | '24h'; lang: string }) {
  return (
    <div className="flex" style={{ height: `${HOUR_PX}px` }}>
      <div className="flex-shrink-0 relative" style={{ width: `${LABEL_W}px` }}>
        <span className={`text-[11px] font-medium tabular-nums pl-2.5 absolute leading-[14px] text-[var(--ink-secondary)] ${hour === START_HOUR ? 'top-0.5' : '-top-[7px]'}`}>
          {formatHour(hour, timeFormat, lang)}
        </span>
      </div>
      <div className="flex-1 flex flex-col">
        <QuarterSlot timeStr={`${pad2(hour)}:00`} isHour={false} />
        <QuarterSlot timeStr={`${pad2(hour)}:15`} isHour={false} />
        <QuarterSlot timeStr={`${pad2(hour)}:30`} isHour={false} />
        <QuarterSlot timeStr={`${pad2(hour)}:45`} isHour={true}  />
      </div>
    </div>
  );
}
