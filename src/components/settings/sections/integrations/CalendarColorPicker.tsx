import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useT } from '../../../../hooks/useT';

const SWATCH_COLORS = [
  '#6366f1',
  '#3b82f6',
  '#0ea5e9',
  '#10b981',
  '#84cc16',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#a2845e',
  '#63da38',
  '#cc73e1',
  '#34aadc',
];

export function CalendarColorPicker({ color, onChange }: { color: string; onChange: (c: string) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const swatchRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  function openPicker() {
    if (!swatchRef.current) return;
    const rect = swatchRef.current.getBoundingClientRect();
    const popW = 152;
    const popH = 130; // approx height
    const left = Math.min(rect.left, window.innerWidth - popW - 8);
    const top = rect.bottom + 6 + popH > window.innerHeight ? rect.top - popH - 6 : rect.bottom + 6;
    setPos({ top, left: Math.max(8, left) });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        swatchRef.current &&
        !swatchRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <>
      <button
        ref={swatchRef}
        onClick={openPicker}
        className="w-4 h-4 rounded-full border flex-shrink-0"
        style={{ background: color, borderColor: 'rgba(0,0,0,0.15)' }}
        title={t('Change color')}
      />
      {open &&
        createPortal(
          <div
            ref={popoverRef}
            className="cx-pop-in fixed z-[200] rounded-xl p-2 w-[152px] bg-(--surface)"
            style={{ boxShadow: 'var(--shadow-pop)', top: pos.top, left: pos.left, border: '1px solid var(--border)' }}
          >
            <div className="grid grid-cols-5 gap-1.5">
              {SWATCH_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                  }}
                  className="w-6 h-6 rounded-full transition-transform hover:scale-110"
                  style={{
                    background: c,
                    boxShadow: color === c ? `0 0 0 2px var(--surface), 0 0 0 3.5px ${c}` : 'none',
                  }}
                />
              ))}
            </div>
            {/* Custom hex input */}
            <div className="mt-2 flex items-center gap-1.5">
              <span
                className="w-5 h-5 rounded-full flex-shrink-0 border"
                style={{ background: color, borderColor: 'rgba(0,0,0,0.15)' }}
              />
              <input
                type="text"
                value={color}
                maxLength={7}
                onChange={(e) => {
                  if (/^#[0-9a-fA-F]{0,6}$/.test(e.target.value)) onChange(e.target.value);
                }}
                className="flex-1 text-[11px] font-mono rounded px-1.5 py-1 outline-none bg-(--surface-2) text-(--text-2)"
                style={{ border: '1px solid var(--border)' }}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
