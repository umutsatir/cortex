import { motion } from 'framer-motion';

/** The look of a task being dragged (DragOverlay). */
export function TaskDragCard({ title }: { title: string }) {
  return (
    // Picked up: tilts and grows slightly (design system "hero drag": tilt -2°, shadow-drag).
    <motion.div
      className="flex items-center gap-2 px-2.5 py-2 text-[13px] font-medium max-w-[240px] cursor-grabbing rounded-(--radius-sm) text-(--ink)"
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--accent)',
        boxShadow: 'var(--shadow-drag)',
      }}
      initial={{ rotate: 0, scale: 1 }}
      animate={{ rotate: -2, scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
    >
      <span className="w-4 h-4 rounded-full flex-shrink-0" style={{ border: '1.5px solid var(--border-strong)' }} />
      <span className="truncate">{title}</span>
    </motion.div>
  );
}
