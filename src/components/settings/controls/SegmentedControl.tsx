import { useId } from 'react';
import { SelectedPill } from './SelectedPill';

interface Props<T> {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}

export function SegmentedControl<T>({ value, onChange, options }: Props<T>) {
  // Each control needs its own layoutId so the pill only slides within it.
  const id = useId();
  return (
    <div className="flex rounded-lg p-0.5 gap-0.5 bg-(--surface-3)">
      {options.map((opt, i) => {
        const active = value === opt.value;
        return (
          <button
            key={i}
            onClick={() => onChange(opt.value)}
            className="cx-press relative px-3 py-1 rounded-md text-[12px] font-medium transition-colors duration-200"
            style={{ color: active ? 'var(--accent-hover)' : 'var(--ink-secondary)' }}
          >
            {active && <SelectedPill layoutId={`seg-${id}`} className="absolute inset-0 rounded-md z-0" />}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
