// Colours of a task block in the timebox.

export interface BlockColor {
  bg: string;
  border: string;
  text: string;
  meta: string;
}

// Design system: task blocks are accent or neutral; a label's own color is the only exception.
const ACCENT_BLOCK: BlockColor = {
  bg: 'var(--accent-soft)',
  border: 'var(--accent-line)',
  text: 'var(--ink)',
  meta: 'var(--accent-hover)',
};

export function getBlockColor(labelColor?: string | null): BlockColor {
  if (labelColor) {
    return {
      bg: `color-mix(in srgb, ${labelColor} 14%, var(--surface))`,
      border: `color-mix(in srgb, ${labelColor} 45%, var(--surface))`,
      text: 'var(--ink)',
      meta: `color-mix(in srgb, ${labelColor} 75%, var(--ink))`,
    };
  }
  return ACCENT_BLOCK;
}
