import { addDays, format, parseISO } from 'date-fns';
import { AnimatePresence, motion } from 'framer-motion';
import type { ParsedTask } from '../../lib/parseTask';
import { useT } from '../../hooks/useT';
import { useDateLocale } from '../../hooks/useDateLocale';
import { useGeneralStore } from '../../store/generalStore';
import { useLabelStore, labelSlug } from '../../store/labelStore';
import { formatDuration, formatTimeStr } from '../../lib/format';
import { toYmd, todayYmd } from '../../lib/date';
import { tokenColor, tokenInk, tokenWash } from './tokenColors';
import { PriorityIcon, RepeatIcon } from '../ui/icons';

const REPEAT_KEY = { daily: 'Every day', weekdays: 'Weekdays', weekly: 'Every week' } as const;

function Chip({
  icon,
  text,
  color,
  muted = false,
}: {
  icon: React.ReactNode;
  text: string;
  color?: string;
  muted?: boolean;
}) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ type: 'spring', stiffness: 600, damping: 32 }}
      className="inline-flex items-center gap-1 h-5 px-1.5 text-[11px] font-medium whitespace-nowrap"
      style={{
        borderRadius: 'var(--radius-xs)',
        background: muted ? 'transparent' : color ? tokenWash(color) : 'var(--accent-soft)',
        color: muted ? 'var(--ink-secondary)' : color ? tokenInk(color) : 'var(--accent-hover)',
        border: muted ? '1px dashed var(--border-strong)' : undefined,
      }}
    >
      {icon}
      {text}
    </motion.span>
  );
}

const I = {
  date: (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
      <rect x="1" y="2" width="8" height="7" rx="1" stroke="currentColor" />
      <path d="M1 4.2h8M3.3 1v2M6.7 1v2" stroke="currentColor" strokeLinecap="round" />
    </svg>
  ),
  due: (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
      <path
        d="M2 9.5V1.2M2 1.5h5.6L6.4 3.6l1.2 2.1H2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  time: (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
      <circle cx="5" cy="5" r="4" stroke="currentColor" />
      <path d="M5 3v2.2l1.4.9" stroke="currentColor" strokeLinecap="round" />
    </svg>
  ),
  duration: (
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
      <path
        d="M3 1h4M3 9h4M3.3 1.2c0 2.3 3.4 2.3 3.4 3.8S3.3 6.7 3.3 8.8M6.7 1.2c0 2.3-3.4 2.3-3.4 3.8s3.4 1.7 3.4 3.8"
        stroke="currentColor"
        strokeLinecap="round"
      />
    </svg>
  ),
  repeat: <RepeatIcon />,
  priority: <PriorityIcon width={8} height={10} fill="currentColor" />,
};

/** Chips showing what quick-entry text was understood as. */
export function ParsePreview({ parsed, compact = false }: { parsed: ParsedTask | null; compact?: boolean }) {
  const t = useT();
  const locale = useDateLocale();
  const timeFormat = useGeneralStore((s) => s.timeFormat);
  const language = useGeneralStore((s) => s.language);
  const labels = useLabelStore((s) => s.labels);
  if (!parsed) return null;

  const chips: { key: string; icon: React.ReactNode; text: string; color?: string }[] = [];
  const dayText = (date: string) => {
    if (date === todayYmd()) return t('Today');
    if (date === toYmd(addDays(new Date(), 1))) return t('Tomorrow');
    return format(parseISO(date), 'EEE, d MMM', { locale });
  };
  if (parsed.date) {
    chips.push({ key: 'date', icon: I.date, text: dayText(parsed.date), color: tokenColor('date', parsed) });
  }
  if (parsed.due) {
    chips.push({
      key: 'due',
      icon: I.due,
      text: `${t('Due')} ${dayText(parsed.due)}`,
      color: tokenColor('due', parsed),
    });
  }
  if (parsed.time)
    chips.push({
      key: 'time',
      icon: I.time,
      text: formatTimeStr(parsed.time, timeFormat, language),
      color: tokenColor('time', parsed),
    });
  if (parsed.minutes)
    chips.push({
      key: 'duration',
      icon: I.duration,
      text: formatDuration(parsed.minutes),
      color: tokenColor('duration', parsed),
    });
  if (parsed.recurrence)
    chips.push({
      key: 'repeat',
      icon: I.repeat,
      text: t(REPEAT_KEY[parsed.recurrence]),
      color: tokenColor('repeat', parsed),
    });
  if (parsed.priority) {
    chips.push({
      key: 'priority',
      icon: I.priority,
      text: t(parsed.priority === 'high' ? 'High' : parsed.priority === 'medium' ? 'Medium' : 'Low'),
      color: tokenColor('priority', parsed),
    });
  }
  if (parsed.labelName) {
    const slug = labelSlug(parsed.labelName);
    const existing = labels.find((l) => labelSlug(l.name) === slug);
    chips.push({
      key: 'label',
      icon: <span>#</span>,
      text: existing ? existing.name : `${parsed.labelName} (${t('new')})`,
      color: tokenColor('label', parsed),
    });
  }

  // Only keywords so far ("tomorrow 14:00"): say what's missing instead of failing silently.
  const needsName = !parsed.title && parsed.tokens.length > 0;
  if (needsName) {
    chips.push({ key: 'needs-name', icon: <span aria-hidden>✎</span>, text: t('Now add what the task is') });
  }

  return (
    <AnimatePresence initial={false}>
      {chips.length > 0 && (
        <motion.div
          key="chips"
          className={`flex flex-wrap gap-1 ${compact ? 'pt-1' : 'pt-2'}`}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.16 }}
        >
          <AnimatePresence initial={false}>
            {chips.map((c) => (
              <Chip key={c.key} icon={c.icon} text={c.text} color={c.color} muted={c.key === 'needs-name'} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
