import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { MAX_EVERY, weekdayName, type RepeatRule } from '../../../lib/recurrence';

type Unit = 'day' | 'week' | 'month' | 'year';
const UNITS: [Unit, string][] = [
  ['day', 'days'],
  ['week', 'weeks'],
  ['month', 'months'],
  ['year', 'years'],
];

interface Props {
  /** The current rule; null or "weekdays" start the editor from a weekly rule. */
  rule: RepeatRule | null;
  /** The task's date: the weekday and day of the month new rules start from. */
  startDay: string;
  onChange: (rule: RepeatRule) => void;
}

/** "Every [2] [weeks]" and, for weeks, the days it falls on. */
export function RepeatCustom({ rule, startDay, onChange }: Props) {
  const t = useT();
  const { language, weekStartsOn } = useGeneralStore(
    useShallow((s) => ({ language: s.language, weekStartsOn: s.weekStartsOn })),
  );
  const start = new Date(`${startDay}T00:00:00`);
  const current = rule && rule.unit !== 'weekdays' ? rule : null;
  const unit: Unit = current?.unit ?? 'week';
  const every = current?.every ?? 1;
  const days = current?.unit === 'week' && current.days.length > 0 ? current.days : [start.getDay()];
  const [count, setCount] = useState(String(every));
  // Follow outside changes (undo) unless the field holds a half-typed number.
  const [savedEvery, setSavedEvery] = useState(every);
  if (savedEvery !== every) {
    setSavedEvery(every);
    setCount(String(every));
  }

  const build = (u: Unit, n: number, d: number[]): RepeatRule => {
    if (u === 'week') return { unit: u, every: n, days: d };
    if (u === 'month') return { unit: u, every: n, day: start.getDate() };
    return { unit: u, every: n };
  };
  const countInput = (
    <input
      type="number"
      min={1}
      max={MAX_EVERY}
      aria-label={t('How often')}
      className="w-12 px-1.5 py-0.5 rounded-(--radius-sm) bg-(--surface-2) border border-(--border) text-(--text-2) outline-none focus:border-(--accent)"
      value={count}
      onChange={(e) => {
        setCount(e.target.value);
        const n = Number(e.target.value);
        if (Number.isInteger(n) && n >= 1 && n <= MAX_EVERY) onChange(build(unit, n, days));
      }}
      onBlur={() => setCount(String(every))}
    />
  );
  const unitSelect = (
    <select
      aria-label={t('Repeat unit')}
      className="px-1.5 py-0.5 rounded-(--radius-sm) bg-(--surface-2) border border-(--border) text-(--text-2) outline-none focus:border-(--accent)"
      value={unit}
      onChange={(e) => onChange(build(e.target.value as Unit, every, days))}
    >
      {UNITS.map(([u, label]) => (
        <option key={u} value={u}>
          {t(label)}
        </option>
      ))}
    </select>
  );
  const order = Array.from({ length: 7 }, (_, i) => (i + weekStartsOn) % 7);

  return (
    <div className="mt-2 flex flex-col gap-2 text-[12px] text-(--text-3)">
      {/* Word order differs: "Every 2 weeks" / "2 haftada bir". */}
      <div className="flex items-center gap-1.5">
        {t('Every {n} {unit}')
          .split(/(\{n\}|\{unit\})/)
          .filter((part) => part.trim())
          .map((part) =>
            part === '{n}' ? (
              <span key="n">{countInput}</span>
            ) : part === '{unit}' ? (
              <span key="unit">{unitSelect}</span>
            ) : (
              <span key={part}>{part.trim()}</span>
            ),
          )}
      </div>
      {unit === 'week' && (
        <div className="flex gap-1">
          {order.map((d) => {
            const on = days.includes(d);
            return (
              <button
                key={d}
                aria-pressed={on}
                className={`cx-press w-8 py-0.5 rounded-(--radius-sm) text-[11px] font-medium border ${
                  on
                    ? 'bg-(--accent-soft) text-(--accent-hover) border-(--accent-line)'
                    : 'bg-(--surface-2) text-(--text-4) border-(--border)'
                }`}
                onClick={() => {
                  const next = on ? days.filter((x) => x !== d) : [...days, d];
                  // At least one day: the last one can't be switched off.
                  if (next.length > 0) onChange(build('week', every, next));
                }}
              >
                {weekdayName(d, language)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
