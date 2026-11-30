import { useLayoutEffect, useRef, useState } from 'react';
import { useLabelStore } from '../../store/labelStore';
import { useGeneralStore } from '../../store/generalStore';
import type { ColoredDayEvent } from '../../hooks/useDayEvents';
import { END_HOUR, HOUR_PX, START_HOUR, timeToOffset } from '../../lib/time';
import { blockBox, layoutTimebox, nowScrollTop } from '../../lib/timeboxLayout';
import { getBlockColor } from '../../lib/blockColor';
import type { Task } from '../../types';
import { DropPreview } from './DropPreview';
import { HourRow } from './HourRow';
import { NowLine } from './NowLine';
import { TimeboxBlock } from './TimeboxBlock';
import { TimeboxEventBlock } from './TimeboxEventBlock';

const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

/** The scrollable day grid: hour rows (drop slots), the now line, task and event blocks. */
export function TimeboxGrid({ date, tasks, events }: { date: string; tasks: Task[]; events: ColoredDayEvent[] }) {
  const labels = useLabelStore((s) => s.labels);
  const timeFormat = useGeneralStore((s) => s.timeFormat);
  const language = useGeneralStore((s) => s.language);
  const totalH = (END_HOUR - START_HOUR) * HOUR_PX;
  const layout = layoutTimebox(tasks, events);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Open at the current time once, on mount; later date changes keep the scroll position.
  const [mountDate] = useState(date);

  useLayoutEffect(() => {
    const top = nowScrollTop(mountDate, new Date());
    if (top !== null && scrollRef.current) scrollRef.current.scrollTop = top;
  }, [mountDate]);

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto">
      <div className="relative" style={{ height: `${totalH}px` }}>
        <DropPreview />

        {HOURS.map((hour) => (
          <div
            key={hour}
            className="absolute w-full"
            style={{ top: `${(hour - START_HOUR) * HOUR_PX}px`, height: `${HOUR_PX}px` }}
          >
            <HourRow hour={hour} timeFormat={timeFormat} lang={language} />
          </div>
        ))}

        <NowLine date={date} />

        {layout.map(({ item, start, end, col, totalCols }) => {
          const { left, width } = blockBox(col, totalCols);

          if (item.kind === 'event') {
            return (
              <TimeboxEventBlock
                key={item.event.key}
                event={item.event}
                start={start}
                end={end}
                left={left}
                width={width}
              />
            );
          }

          const task = item.task;
          const labelColor = labels.find((l) => l.id === task.label)?.color ?? null;
          const color = getBlockColor(labelColor);
          return (
            <div
              key={task.id}
              className="absolute"
              style={{ top: `${timeToOffset(task.timebox_start!)}px`, left: `${left}px`, width: `${width}px` }}
            >
              <TimeboxBlock task={task} color={color} lang={language} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
