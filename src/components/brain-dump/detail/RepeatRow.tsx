import { useState } from 'react';
import { useTaskStore } from '../../../store/taskStore';
import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { todayYmd } from '../../../lib/date';
import { describeRule, encodeRule, parseRule, type RepeatRule } from '../../../lib/recurrence';
import { RepeatIcon } from '../../ui/icons';
import type { Recurrence, Task } from '../../../types';
import { DetailRow } from './DetailRow';
import { RepeatCustom } from './RepeatCustom';

type Preset = 'never' | 'day' | 'weekdays' | 'week' | 'month' | 'year';
const PRESETS: Preset[] = ['never', 'day', 'weekdays', 'week', 'month', 'year'];

/** The preset `rule` is, or null for anything set with "Custom". */
function presetOf(rule: RepeatRule | null): Preset | null {
  if (!rule) return 'never';
  if (rule.unit === 'weekdays') return 'weekdays';
  if (rule.every !== 1 || (rule.unit === 'week' && rule.days.length > 0)) return null;
  return rule.unit;
}

function ruleFor(preset: Exclude<Preset, 'never'>, startDay: string): RepeatRule {
  if (preset === 'weekdays') return { unit: 'weekdays' };
  if (preset === 'week') return { unit: 'week', every: 1, days: [] };
  if (preset === 'month') return { unit: 'month', every: 1, day: Number(startDay.slice(8)) };
  return { unit: preset, every: 1 };
}

const chipClass = (active: boolean) =>
  `cx-press px-2 py-0.5 rounded-full text-[11px] font-medium border ${
    active
      ? 'bg-(--accent-soft) text-(--accent-hover) border-(--accent-line)'
      : 'bg-(--surface-2) text-(--text-4) border-(--border)'
  }`;

export function RepeatRow({ task }: { task: Task }) {
  const t = useT();
  const language = useGeneralStore((s) => s.language);
  const updateTask = useTaskStore((s) => s.updateTask);
  const rule = parseRule(task.recurrence);
  const preset = presetOf(rule);
  const [customOpen, setCustomOpen] = useState(false);
  const showCustom = customOpen || (task.recurrence !== null && preset === null);
  // The day the rule counts from; a repeating task needs one.
  const startDay = task.scheduled_date ?? todayYmd();

  const save = (recurrence: Recurrence | null) =>
    updateTask(task.id, {
      recurrence,
      ...(recurrence && !task.scheduled_date ? { scheduled_date: startDay } : {}),
    });

  return (
    <DetailRow icon={<RepeatIcon size={13} strokeWidth={0.9} />} label={t('Repeat')}>
      <div className="flex gap-1.5 flex-wrap">
        {PRESETS.map((p) => (
          <button
            key={p}
            className={chipClass(!showCustom && preset === p)}
            onClick={() => {
              setCustomOpen(false);
              void save(p === 'never' ? null : encodeRule(ruleFor(p, startDay)));
            }}
          >
            {p === 'never' ? t('Never') : describeRule(ruleFor(p, startDay), language)}
          </button>
        ))}
        <button className={chipClass(showCustom)} onClick={() => setCustomOpen(true)}>
          {t('Custom…')}
        </button>
      </div>
      {showCustom && <RepeatCustom rule={rule} startDay={startDay} onChange={(r) => void save(encodeRule(r))} />}
    </DetailRow>
  );
}
