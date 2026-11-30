interface Props {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  /** Filled with the accent color instead of the neutral surface. */
  primary?: boolean;
}

export function SmallButton({ onClick, children, disabled, primary }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1.5 rounded-lg text-[12px] font-medium disabled:opacity-50 flex-shrink-0"
      style={
        primary
          ? { background: 'var(--accent-strong)', color: 'var(--on-accent)' }
          : { background: 'var(--surface-3)', color: 'var(--text-3)', border: '1px solid var(--border)' }
      }
    >
      {children}
    </button>
  );
}
