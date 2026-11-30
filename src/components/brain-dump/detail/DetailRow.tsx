interface Props {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}

/** One labelled field row of the task detail panel. */
export function DetailRow({ icon, label, children }: Props) {
  return (
    <div className="flex items-center gap-3 py-2.5 border-b last:border-b-0 border-(--border-subtle)">
      <div className="flex items-center gap-2 w-32 flex-shrink-0 text-(--text-4)">
        {icon}
        <span className="text-[12px]">{label}</span>
      </div>
      <div className="flex-1 text-[13px] text-(--text-2)">{children}</div>
    </div>
  );
}
