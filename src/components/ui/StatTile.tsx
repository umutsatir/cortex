/** One number with a caption above and an optional note below (stats and weekly review). */
export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div
      className="flex-1 min-w-0 px-3.5 py-3 bg-(--surface-sunken) rounded-(--radius-md)"
      style={{ border: '1px solid var(--border)' }}
    >
      <div className="cx-section truncate">{label}</div>
      <div className="mt-1.5 text-[22px] leading-7 font-semibold tracking-[-0.02em] tabular-nums text-(--ink)">
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[12px] truncate text-(--ink-secondary)">{sub}</div>}
    </div>
  );
}
