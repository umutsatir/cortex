import { motion } from 'framer-motion';
import { useT } from '../../../hooks/useT';
import { CheckIcon } from '../../ui/icons';

interface Props {
  done: boolean;
  isDragging: boolean;
  /** Ring colour when not done; defaults to the strong border. */
  checkColor?: string;
  onToggle: () => void;
}

/** The round checkbox; pops and draws its check when completed. */
export function TaskCheckButton({ done, isDragging, checkColor, onToggle }: Props) {
  const t = useT();
  return (
    <motion.button
      aria-label={t(done ? 'Mark as not done' : 'Mark as done')}
      className="flex-shrink-0 mt-[2px] w-4 h-4 rounded-full flex items-center justify-center transition-[border-color,background-color] duration-150 hover:!border-[var(--accent)]"
      style={{
        visibility: isDragging ? 'hidden' : undefined,
        border: `1.5px solid ${done ? 'var(--accent)' : (checkColor ?? 'var(--border-strong)')}`,
        background: done ? 'var(--accent)' : undefined,
      }}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.8 }}
      animate={done ? { scale: [1, 1.28, 1] } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 600, damping: 18 }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {done ? (
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
          <motion.path
            d="M1.5 4L3.5 6L6.5 2"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.22, delay: 0.05, ease: 'easeOut' }}
          />
        </svg>
      ) : (
        // Hint of the check on hover.
        <CheckIcon color="var(--accent)" className="opacity-0 group-hover:opacity-40 transition-opacity" />
      )}
    </motion.button>
  );
}
