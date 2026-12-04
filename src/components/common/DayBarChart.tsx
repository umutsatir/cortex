import { useState } from 'react';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import { useT } from '../../hooks/useT';
import { useDateLocale } from '../../hooks/useDateLocale';

const CHART_H = 120;

interface Props {
  title: string;
  days: { date: string; planned: number; done: number }[];
  /** Drawn stronger, e.g. today. */
  highlight?: string;
}

/** Done (bar) against planned (track) for a run of days, with a hover tooltip. */
export function DayBarChart({ title, days, highlight }: Props) {
  const t = useT();
  const locale = useDateLocale();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => Math.max(d.planned, d.done)));
  const done = days.reduce((n, d) => n + d.done, 0);
  const planned = days.reduce((n, d) => n + d.planned, 0);

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[13px] font-semibold text-(--ink)">{title}</span>
        <span className="text-[12px] tabular-nums text-(--ink-secondary)">
          {done} {t('done')} · {planned} {t('planned')}
        </span>
      </div>
      <div className="relative flex items-end gap-3 px-1" style={{ height: CHART_H + 22 }}>
        {days.map((d, i) => {
          const strong = d.date === highlight;
          return (
            <div
              key={d.date}
              className="relative flex-1 flex flex-col items-center justify-end h-full"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <div
                className="relative w-full flex items-end justify-center"
                style={{ height: CHART_H, borderBottom: '1px solid var(--border)' }}
              >
                {/* planned track */}
                <div
                  className="absolute bottom-0 w-[60%] max-w-[36px] bg-(--surface-hover)"
                  style={{ height: (d.planned / max) * CHART_H, borderRadius: '4px 4px 0 0' }}
                />
                <motion.div
                  className="relative w-[60%] max-w-[36px]"
                  style={{
                    background: strong ? 'var(--accent-strong)' : 'var(--accent)',
                    borderRadius: '4px 4px 0 0',
                    opacity: hover === null || hover === i ? 1 : 0.55,
                  }}
                  initial={{ height: 0 }}
                  animate={{ height: (d.done / max) * CHART_H }}
                  transition={{ type: 'spring', stiffness: 260, damping: 30, delay: i * 0.03 }}
                />
              </div>
              <span
                className="mt-1.5 text-[11px] font-medium"
                style={{ color: strong ? 'var(--accent-hover)' : 'var(--ink-secondary)' }}
              >
                {format(parseISO(d.date), 'EEE', { locale })}
              </span>
              {hover === i && (
                <div
                  className="cx-pop-in absolute bottom-full mb-1 z-10 px-2 py-1 text-[11px] whitespace-nowrap pointer-events-none bg-(--ink) text-(--surface) rounded-(--radius-xs)"
                  style={{ boxShadow: 'var(--shadow-pop)' }}
                >
                  {format(parseISO(d.date), 'EEE d MMM', { locale })} · {d.done} {t('done')} / {d.planned}{' '}
                  {t('planned')}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 mt-2 text-[11px] text-(--ink-secondary)">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-(--accent)" />
          {t('Done')}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-[3px] bg-(--surface-hover)"
            style={{ border: '1px solid var(--border)' }}
          />
          {t('Planned')}
        </span>
      </div>
    </div>
  );
}
