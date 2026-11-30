/** Small uppercase heading above a group of settings. */
export function SectionLabel({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-widest text-(--text-4) ${className}`}>
      {children}
    </p>
  );
}
