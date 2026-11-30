import { useEffect, useState } from 'react';
import { useGeneralStore } from '../../../store/generalStore';
import { useT } from '../../../hooks/useT';
import { DEFAULT_QUICK_SHORTCUT, formatShortcut, shortcutFromEvent } from '../../../lib/shortcut';
import { useShortcutStatus } from '../../../store/shortcutStatusStore';
import { SettingRow } from '../controls/SettingRow';

/** Shows the global quick-add shortcut; click it, then press new keys to change it. */
export function QuickShortcutRow() {
  const keys = useGeneralStore((s) => s.quickShortcutKeys);
  const setKeys = useGeneralStore((s) => s.setQuickShortcutKeys);
  const error = useShortcutStatus((s) => s.error);
  const [recording, setRecording] = useState(false);
  const [needsModifier, setNeedsModifier] = useState(false);
  const t = useT();

  useEffect(() => {
    if (!recording) return;
    // Capture phase, so Esc doesn't close Settings and letters don't trigger app shortcuts.
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        setRecording(false);
        return;
      }
      const r = shortcutFromEvent(e);
      if (!r) return;
      if ('error' in r) {
        setNeedsModifier(true);
        return;
      }
      setKeys(r.accel);
      setRecording(false);
    };
    const stop = () => setRecording(false);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', stop);
    };
  }, [recording, setKeys]);

  const hint = recording
    ? needsModifier
      ? t('Include ⌘, ⌥ or ⌃ so it doesn’t get in the way of typing.')
      : t('Press the new shortcut. Esc cancels.')
    : error === 'taken'
      ? t(
          'Another app on this Mac already uses this shortcut (often Raycast, Alfred or ChatGPT). Click to pick a different one.',
        )
      : t('Click to change it.');

  return (
    <SettingRow label={t('Shortcut')} hint={hint} hintDanger={!!error && !recording}>
      <div className="flex items-center gap-2">
        {keys !== DEFAULT_QUICK_SHORTCUT && !recording && (
          <button
            onClick={() => setKeys(DEFAULT_QUICK_SHORTCUT)}
            className="text-[11px] font-medium hover:underline text-(--ink-secondary)"
          >
            {t('Reset')}
          </button>
        )}
        <button
          onClick={() => {
            setNeedsModifier(false);
            setRecording((r) => !r);
          }}
          className="cx-press min-w-[84px] h-7 px-2.5 text-[12px] font-medium font-mono transition-[border-color,box-shadow] rounded-(--radius-sm)"
          style={{
            background: recording ? 'var(--accent-soft)' : 'var(--surface-3)',
            color: recording ? 'var(--accent-hover)' : error ? 'var(--danger)' : 'var(--text-2)',
            border: `1px solid ${recording ? 'var(--accent)' : error ? 'var(--danger)' : 'var(--border)'}`,
            boxShadow: recording ? '0 0 0 3px var(--accent-soft)' : undefined,
          }}
        >
          {recording ? t('Press keys…') : formatShortcut(keys)}
        </button>
      </div>
    </SettingRow>
  );
}
