import { describe, expect, it } from 'vitest';
import { formatShortcut, shortcutFromEvent } from './shortcut';

describe('formatShortcut', () => {
  it.each([
    ['Alt+Space', '⌥Space'],
    ['Super+Shift+KeyK', '⇧⌘K'],
    ['Shift+Super+Control+Alt+Digit1', '⌃⌥⇧⌘1'],
    ['Control+Enter', '⌃↩'],
    ['Super+Comma', '⌘,'],
    ['Alt+ArrowUp', '⌥↑'],
    ['Super+F5', '⌘F5'],
  ])('%s -> %s', (accel, out) => {
    expect(formatShortcut(accel)).toBe(out);
  });
});

describe('shortcutFromEvent', () => {
  const ev = (over: Partial<KeyboardEvent>) =>
    ({
      key: 'k',
      code: 'KeyK',
      metaKey: false,
      altKey: false,
      ctrlKey: false,
      shiftKey: false,
      ...over,
    }) as KeyboardEvent;

  it('waits while only modifiers are held', () => {
    for (const key of ['Meta', 'Alt', 'Control', 'Shift'])
      expect(shortcutFromEvent(ev({ key, metaKey: true }))).toBeNull();
  });

  it('needs ⌘, ⌥ or ⌃ (Shift alone is not enough)', () => {
    expect(shortcutFromEvent(ev({}))).toEqual({ error: 'modifier' });
    expect(shortcutFromEvent(ev({ shiftKey: true }))).toEqual({ error: 'modifier' });
  });

  it('builds the accelerator in Control, Alt, Shift, Super order from the physical key code', () => {
    expect(shortcutFromEvent(ev({ metaKey: true, shiftKey: true }))).toEqual({ accel: 'Shift+Super+KeyK' });
    expect(shortcutFromEvent(ev({ key: ' ', code: 'Space', altKey: true }))).toEqual({ accel: 'Alt+Space' });
    expect(shortcutFromEvent(ev({ ctrlKey: true, altKey: true, shiftKey: true, metaKey: true }))).toEqual({
      accel: 'Control+Alt+Shift+Super+KeyK',
    });
  });

  it('round-trips through formatShortcut', () => {
    const r = shortcutFromEvent(ev({ metaKey: true, shiftKey: true }));
    expect(r && 'accel' in r && formatShortcut(r.accel)).toBe('⇧⌘K');
  });
});
