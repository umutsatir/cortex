import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useT } from '../../hooks/useT';
import { usePaletteItems } from '../../hooks/usePaletteItems';
import { groupHeaderAt, type PaletteItem } from '../../lib/palette';

export function CommandPalette({ onClose, onOpenStats }: { onClose: () => void; onOpenStats: () => void }) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const t = useT();
  const items = usePaletteItems(query, { onClose, onOpenStats });

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  // A new query starts the selection over at the top.
  function onQueryChange(value: string) {
    setQuery(value);
    setIndex(0);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[index]?.run();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }
  }

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[60] flex justify-center pt-[14vh]"
      style={{ background: 'rgba(0,0,0,0.28)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onClick={onClose}
    >
      <motion.div
        className="w-[560px] self-start flex flex-col overflow-hidden"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-pop)',
          maxHeight: '60vh',
        }}
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -8 }}
        transition={{ type: 'spring', stiffness: 600, damping: 40 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t('Command palette')}
      >
        <div
          className="flex items-center gap-2.5 px-4 h-12 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" className="text-(--ink-secondary)">
            <circle cx="7" cy="7" r="4.75" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <input
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t('Search tasks or type a command…')}
            className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-[var(--ink-muted)] text-(--ink)"
            role="combobox"
            aria-expanded
            aria-controls="cx-palette-list"
          />
          <kbd className="cx-kbd">esc</kbd>
        </div>

        <div ref={listRef} id="cx-palette-list" role="listbox" className="overflow-y-auto py-1.5">
          {items.length === 0 && (
            <div className="px-4 py-6 text-center text-[13px] text-(--ink-secondary)">{t('No results')}</div>
          )}
          {items.map((it, i) => (
            <PaletteRow
              key={it.id}
              item={it}
              index={i}
              header={groupHeaderAt(items, i)}
              active={i === index}
              onHover={setIndex}
            />
          ))}
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}

interface RowProps {
  item: PaletteItem;
  index: number;
  /** Group name shown above the row when it starts a new group. */
  header: string | null;
  active: boolean;
  onHover: (index: number) => void;
}

function PaletteRow({ item, index, header, active, onHover }: RowProps) {
  const t = useT();
  return (
    <div>
      {header && <div className="cx-section px-4 pt-2.5 pb-1">{t(header)}</div>}
      <div
        data-index={index}
        role="option"
        aria-selected={active}
        onMouseMove={() => onHover(index)}
        onClick={item.run}
        className="relative mx-1.5 flex items-center gap-2.5 h-9 px-2.5 cursor-pointer text-[13px]"
        style={{ color: item.done ? 'var(--ink-secondary)' : 'var(--ink)' }}
      >
        {active && (
          <motion.span
            layoutId="palette-active"
            className="absolute inset-0 z-0"
            style={{ background: 'var(--accent-soft)', borderRadius: 'var(--radius-sm)' }}
            transition={{ type: 'spring', stiffness: 700, damping: 45 }}
          />
        )}
        {item.group === 'Tasks' && (
          <span
            className="relative z-10 w-3.5 h-3.5 rounded-full flex-shrink-0"
            style={{
              border: `1.5px solid ${item.done ? 'var(--accent)' : 'var(--border-strong)'}`,
              background: item.done ? 'var(--accent)' : undefined,
            }}
          />
        )}
        <span className={`relative z-10 flex-1 truncate ${item.done ? 'line-through' : ''}`}>{item.title}</span>
        {item.hint && <span className="relative z-10 text-[11px] font-medium text-(--ink-secondary)">{item.hint}</span>}
      </div>
    </div>
  );
}
