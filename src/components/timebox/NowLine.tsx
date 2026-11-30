import { useGeneralStore } from '../../store/generalStore';
import { useNow } from '../../hooks/useNow';
import { LABEL_W, minutesToTime } from '../../lib/time';
import { formatTimeStr } from '../../lib/format';
import { nowLine } from '../../lib/timeboxLayout';

/** The current time across the grid, shown only on today and within the grid's hours. */
export function NowLine({ date }: { date: string }) {
  const timeFormat = useGeneralStore((s) => s.timeFormat);
  const language = useGeneralStore((s) => s.language);
  const line = nowLine(date, useNow());
  if (!line) return null;

  return (
    <div
      className="absolute left-0 right-0 flex items-center z-10 pointer-events-none"
      style={{ top: `${line.offset - 1}px` }}
    >
      <span className="absolute left-1 -translate-y-1/2 top-1/2 px-1 text-[10px] font-semibold leading-[14px] tabular-nums bg-[var(--now-strong)] text-[var(--on-accent)] rounded-[var(--radius-xs)]">
        {formatTimeStr(minutesToTime(line.minutes), timeFormat, language)}
      </span>
      <div className="flex items-center flex-1" style={{ marginLeft: LABEL_W }}>
        <div className="cx-pulse w-2 h-2 rounded-full flex-shrink-0 -ml-1 bg-[var(--now)]" />
        <div className="flex-1 h-[2px] bg-[var(--now)]" />
      </div>
    </div>
  );
}
