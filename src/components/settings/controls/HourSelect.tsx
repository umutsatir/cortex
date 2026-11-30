import { hourToTime } from '../../../lib/time';

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, h) => h);

interface Props {
  value: number;
  onChange: (h: number) => void;
  min?: number;
  max?: number;
}

export function HourSelect({ value, onChange, min = 0, max = 23 }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-7 pl-2 pr-1 text-[12px] font-medium tabular-nums outline-none cursor-pointer text-(--text-2) rounded-(--radius-sm)"
      style={{ background: 'var(--surface-3)', border: '1px solid var(--border)' }}
    >
      {HOUR_OPTIONS.filter((h) => h >= min && h <= max).map((h) => (
        <option key={h} value={h}>
          {hourToTime(h)}
        </option>
      ))}
    </select>
  );
}
