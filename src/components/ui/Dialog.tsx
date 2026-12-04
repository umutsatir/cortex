import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useT } from '../../hooks/useT';
import { CloseIcon } from './icons';

interface Props {
  title: string;
  /** Next to the title, e.g. a date range with arrows. */
  subtitle?: ReactNode;
  width: number;
  onClose: () => void;
  children: ReactNode;
}

/** Centered modal card over a dimmed backdrop; Esc or a click outside closes it. */
export function Dialog({ title, subtitle, width, onClose, children }: Props) {
  const t = useT();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.35)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
    >
      <motion.div
        className="p-5 max-h-[88vh] overflow-y-auto bg-(--surface) rounded-(--radius-xl)"
        style={{ width, border: '1px solid var(--border)', boxShadow: 'var(--shadow-pop)' }}
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-baseline gap-3 min-w-0">
            <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-(--ink)">{title}</h2>
            {subtitle}
          </div>
          <button
            onClick={onClose}
            className="cx-press flex-shrink-0 w-7 h-7 flex items-center justify-center hover:bg-[var(--surface-hover)] text-(--ink-secondary) rounded-(--radius-sm)"
            aria-label={t('Close')}
          >
            <CloseIcon size={11} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>,
    document.body,
  );
}
