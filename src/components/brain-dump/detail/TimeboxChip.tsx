import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { formatTimeStr } from '../../../lib/format';

interface Props {
  start: string;
  end: string;
}

/** Shows the calendar slot a timeboxed task occupies. */
export function TimeboxChip({ start, end }: Props) {
  const t = useT();
  const timeFormat = useGeneralStore((s) => s.timeFormat);
  const language = useGeneralStore((s) => s.language);
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg mb-4" style={{ background: 'var(--accent-bg)' }}>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-(--accent)">
        <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M6 3.5v2.5l1.5 1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <span className="text-[12px] text-(--accent-text)">
        {t('Timeboxed')} {formatTimeStr(start, timeFormat, language)} – {formatTimeStr(end, timeFormat, language)}
      </span>
    </div>
  );
}
