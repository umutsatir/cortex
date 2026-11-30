import { cloneElement, useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

const OPEN_DELAY = 450;
/** After one tooltip closes, the next opens at once while you move along a toolbar. */
const WARM_WINDOW = 400;
let lastClosedAt = 0;

/**
 * Open/close timing for one tooltip, kept outside render: the pending timer and the
 * hovered element live here, and `setShown` gets the element once the delay has passed.
 */
function createOpener(setShown: (update: (shown: HTMLElement | null) => HTMLElement | null) => void) {
  let timer: number | undefined;
  let anchor: HTMLElement | null = null;
  return {
    attach: (el: HTMLElement | null) => {
      anchor = el;
    },
    show: () => {
      window.clearTimeout(timer);
      if (document.body.classList.contains('cx-dragging')) return;
      const warm = Date.now() - lastClosedAt < WARM_WINDOW;
      timer = window.setTimeout(() => setShown(() => anchor), warm ? 0 : OPEN_DELAY);
    },
    hide: () => {
      window.clearTimeout(timer);
      setShown((was) => {
        if (was) lastClosedAt = Date.now();
        return null;
      });
    },
    dispose: () => window.clearTimeout(timer),
  };
}

interface Props {
  /** What the control is. */
  label: string;
  /** One or two sentences on what it does, for controls whose icon doesn't say it all. */
  hint?: string;
  /** Key that triggers it, shown as a kbd chip. */
  shortcut?: string;
  children: ReactElement<{
    onPointerEnter?: (e: React.PointerEvent) => void;
    onPointerLeave?: (e: React.PointerEvent) => void;
    onPointerDown?: (e: React.PointerEvent) => void;
    onFocus?: (e: React.FocusEvent) => void;
    onBlur?: (e: React.FocusEvent) => void;
    ref?: React.Ref<HTMLElement>;
  }>;
}

/**
 * Hover/focus tooltip rendered in a portal. WebKit in Tauri shows native `title` tooltips
 * late or not at all, so controls that need explaining use this instead.
 */
export function Tooltip({ label, hint, shortcut, children }: Props) {
  // The element the bubble points at while open; null when closed.
  const [shown, setShown] = useState<HTMLElement | null>(null);
  const [{ attach, show, hide, dispose }] = useState(() => createOpener(setShown));

  useEffect(() => dispose, [dispose]);

  const p = children.props;
  const trigger = cloneElement(children, {
    ref: attach,
    onPointerEnter: (e: React.PointerEvent) => {
      p.onPointerEnter?.(e);
      show();
    },
    onPointerLeave: (e: React.PointerEvent) => {
      p.onPointerLeave?.(e);
      hide();
    },
    onPointerDown: (e: React.PointerEvent) => {
      p.onPointerDown?.(e);
      hide();
    },
    // Keyboard focus only: a mouse click also focuses the button.
    onFocus: (e: React.FocusEvent) => {
      p.onFocus?.(e);
      if ((e.target as HTMLElement).matches(':focus-visible')) show();
    },
    onBlur: (e: React.FocusEvent) => {
      p.onBlur?.(e);
      hide();
    },
  });

  return (
    <>
      {trigger}
      {createPortal(
        <AnimatePresence>
          {shown && <Bubble anchor={shown} label={label} hint={hint} shortcut={shortcut} />}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

const GAP = 8;
const MARGIN = 8;

function Bubble({
  anchor,
  label,
  hint,
  shortcut,
}: {
  anchor: HTMLElement;
  label: string;
  hint?: string;
  shortcut?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null);

  useLayoutEffect(() => {
    const a = anchor.getBoundingClientRect();
    const b = ref.current!.getBoundingClientRect();
    const below = a.bottom + GAP + b.height <= window.innerHeight - MARGIN;
    const top = below ? a.bottom + GAP : a.top - GAP - b.height;
    const center = a.left + a.width / 2 - b.width / 2;
    const left = Math.min(Math.max(center, MARGIN), window.innerWidth - b.width - MARGIN);
    setPos({ left, top, below });
  }, [anchor]);

  return (
    <motion.div
      ref={ref}
      role="tooltip"
      initial={{ opacity: 0, y: pos?.below === false ? 3 : -3, scale: 0.97 }}
      animate={pos ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.08 } }}
      transition={{ duration: 0.14, ease: [0.2, 0.7, 0.2, 1] }}
      className="fixed z-[1000] pointer-events-none select-none rounded-[var(--radius-sm)] bg-[var(--surface)] border border-[var(--border)]"
      style={{
        left: pos?.left ?? -9999,
        top: pos?.top ?? -9999,
        maxWidth: hint ? 240 : 320,
        padding: hint ? '7px 10px 8px' : '5px 8px',
        boxShadow: 'var(--shadow-pop)',
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-[12px] font-semibold leading-[16px] text-[var(--ink)]">{label}</span>
        {shortcut && <kbd className="cx-kbd ml-auto">{shortcut}</kbd>}
      </div>
      {hint && <div className="mt-1 text-[11.5px] leading-[16px] text-[var(--ink-secondary)]">{hint}</div>}
    </motion.div>
  );
}
