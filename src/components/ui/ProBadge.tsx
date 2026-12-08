import { useT } from '../../hooks/useT';

/** Small "Pro" pill next to a paid feature. */
export function ProBadge() {
  const t = useT();
  return (
    <span className="px-1.5 py-px rounded-(--radius-sm) text-[10px] font-semibold uppercase tracking-wide bg-(--accent-soft) text-(--accent-hover)">
      {t('Pro')}
    </span>
  );
}
