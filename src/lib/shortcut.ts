// The global quick-add shortcut: stored as an accelerator string ("Alt+Space",
// "Super+Shift+KeyK") that Rust parses, shown with macOS symbols ("⌥Space", "⇧⌘K").

export const DEFAULT_QUICK_SHORTCUT = 'Alt+Space';

/** Modifier names in macOS display order (⌃⌥⇧⌘). */
const MODS: [name: string, symbol: string][] = [
  ['Control', '⌃'],
  ['Alt', '⌥'],
  ['Shift', '⇧'],
  ['Super', '⌘'],
];

const KEY_SYMBOLS: Record<string, string> = {
  Space: 'Space',
  Enter: '↩',
  Tab: '⇥',
  Backspace: '⌫',
  Delete: '⌦',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
};

/** "Super+Shift+KeyK" → "⇧⌘K". */
export function formatShortcut(accel: string): string {
  const parts = accel.split('+');
  const key = parts[parts.length - 1];
  const mods = MODS.filter(([name]) => parts.includes(name))
    .map(([, s]) => s)
    .join('');
  const keyText = KEY_SYMBOLS[key] ?? key.replace(/^Key/, '').replace(/^Digit/, '');
  return `${mods}${keyText}`;
}

/**
 * The accelerator for a key press, or a reason it can't be used. A global shortcut needs
 * ⌘, ⌥ or ⌃ so it doesn't swallow ordinary typing in other apps.
 */
export function shortcutFromEvent(e: KeyboardEvent): { accel: string } | { error: 'modifier' } | null {
  if (['Meta', 'Alt', 'Control', 'Shift'].includes(e.key)) return null; // still holding modifiers
  if (!e.metaKey && !e.altKey && !e.ctrlKey) return { error: 'modifier' };
  const mods = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(
    Boolean,
  ) as string[];
  return { accel: [...mods, e.code].join('+') };
}
