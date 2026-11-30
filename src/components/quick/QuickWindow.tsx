import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { invoke } from '@tauri-apps/api/core';
import { emitTo, listen } from '@tauri-apps/api/event';
import { useT } from '../../hooks/useT';
import { parseInput } from '../../lib/actions';
import { useGeneralStore } from '../../store/generalStore';
import { useLabelStore } from '../../store/labelStore';
import { applyTheme, useThemeStore } from '../../store/themeStore';
import { ParsePreview } from '../common/ParsePreview';
import { SmartInput } from '../common/SmartInput';
import { PlusIcon } from '../ui/icons';

/** Payload of `quick-add-text`, handled by the main window (it owns the tasks and undo). */
export interface QuickAddPayload {
  text: string;
}

/**
 * The global quick-add box (⌥Space), in its own transparent window above other apps.
 * It only collects text; the main window parses and saves it like any other input.
 */
export function QuickWindow() {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const controls = useAnimationControls();
  const t = useT();
  const parsed = value.trim() ? parseInput(value) : null;

  useEffect(() => {
    const unlisten = listen('quick-show', async () => {
      // The panel is on screen but transparent: reset the box, let that paint, then reveal
      // it, so the last frame from the previous open never flashes. A short fade, no sliding.
      controls.set({ opacity: 0, scale: 0.985 });
      setValue('');
      inputRef.current?.focus();
      // Settings and labels may have changed in the main window since this one loaded.
      await Promise.all([
        useGeneralStore.persist.rehydrate(),
        useLabelStore.persist.rehydrate(),
        useThemeStore.persist.rehydrate(),
      ]);
      const { theme, accent } = useThemeStore.getState();
      applyTheme(theme, accent);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await invoke('quick_reveal');
      void controls.start({ opacity: 1, scale: 1, transition: { duration: 0.12, ease: [0.2, 0.7, 0.2, 1] } });
    });
    return () => {
      void unlisten.then((fn) => fn());
    };
  }, [controls]);

  // Clicking elsewhere hides it natively (the panel resigns key); this is for Esc / Enter.
  const close = () => {
    void invoke('quick_close');
  };

  async function submit() {
    const text = value.trim();
    if (!text || !parsed?.title) return; // ParsePreview asks for a name
    await emitTo<QuickAddPayload>('main', 'quick-add-text', { text });
    setValue('');
    close();
  }

  return (
    // The window is transparent; a click on the empty part closes it like a click outside.
    // The padding leaves room for the shadow: the window is transparent but still clips what
    // falls outside it, which showed as a hard-edged rectangle.
    <div
      className="h-screen w-screen px-6 pt-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={controls}
        className="px-4 py-3"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 14,
          // Kept tight: the window is transparent, a wide glow reads as a smudge over other apps.
          boxShadow: '0 6px 20px rgba(0,0,0,.16), 0 1px 3px rgba(0,0,0,.10)',
        }}
      >
        <div className="flex items-center gap-3 h-9">
          <PlusIcon size={18} strokeWidth={1.6} className="flex-shrink-0" style={{ color: 'var(--accent)' }} />
          <SmartInput
            ref={inputRef}
            autoFocus
            value={value}
            parsed={parsed}
            onChange={setValue}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void submit();
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                close();
              }
            }}
            placeholder={t('e.g. “Call Ali tomorrow 14:00 45m #work p1”')}
            className="text-[17px]"
          />
          <kbd className="cx-kbd">↵</kbd>
        </div>
        <ParsePreview parsed={parsed} />
      </motion.div>
    </div>
  );
}
