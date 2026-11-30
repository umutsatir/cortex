import { beforeEach, describe, expect, it, vi } from 'vitest';

const startDragging = vi.fn();
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: () => ({ startDragging }) }));

const { startWindowDrag } = await import('./layout');

/** A pointer event whose target is (or is inside) an element matching `insideControl`. */
function pointerOn(insideControl: boolean) {
  return {
    target: { closest: () => (insideControl ? {} : null) } as unknown as EventTarget,
    stopPropagation: vi.fn(),
  };
}

describe('startWindowDrag', () => {
  beforeEach(() => startDragging.mockClear());

  it('drags the window from empty toolbar space and keeps the pointer from dnd-kit', () => {
    const e = pointerOn(false);
    startWindowDrag(e);
    expect(e.stopPropagation).toHaveBeenCalled();
    expect(startDragging).toHaveBeenCalledOnce();
  });

  it('leaves presses on buttons, inputs and links alone', () => {
    const e = pointerOn(true);
    startWindowDrag(e);
    expect(e.stopPropagation).not.toHaveBeenCalled();
    expect(startDragging).not.toHaveBeenCalled();
  });
});
