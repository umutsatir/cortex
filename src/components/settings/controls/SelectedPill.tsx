import { motion } from 'framer-motion';

const PILL_SPRING = { type: 'spring', stiffness: 520, damping: 38 } as const;

/** The raised pill behind the selected option; slides between options sharing a layoutId. */
export function SelectedPill({ layoutId, className }: { layoutId: string; className: string }) {
  return (
    <motion.span
      layoutId={layoutId}
      className={className}
      style={{ background: 'var(--surface)', boxShadow: 'var(--shadow-card), 0 0 0 1px var(--border)' }}
      transition={PILL_SPRING}
    />
  );
}
