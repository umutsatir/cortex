interface Props {
  label: string;
  hint?: string;
  /** Shows the hint in the danger color (e.g. a shortcut another app already uses). */
  hintDanger?: boolean;
  children: React.ReactNode;
}

/** One settings line: label and hint on the left, the control on the right. */
export function SettingRow({ label, hint, hintDanger, children }: Props) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b last:border-b-0 border-(--border-subtle)">
      <div className="min-w-0">
        <div className="text-[13px] text-(--text-2)">{label}</div>
        {hint && (
          <div className={`text-[11px] mt-0.5 ${hintDanger ? 'text-(--danger)' : 'text-(--text-4)'}`}>{hint}</div>
        )}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}
