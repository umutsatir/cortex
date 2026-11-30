// Fixed sizes of the window chrome and side panels, and the window-drag helper for toolbars.
import { getCurrentWindow } from '@tauri-apps/api/window';

export const TOOLBAR_H = 52;
/** Room for the macOS traffic lights when a toolbar starts at the window's left edge. */
export const TRAFFIC_LIGHTS_W = 80;
/** Width of the left panel (Brain Dump, or Today's task list). */
export const SIDE_PANEL_W = 280;
/** Width of the timebox panel. */
export const TIMEBOX_W = 300;

/** Lets empty toolbar space drag the window without dnd-kit grabbing the pointer. */
export function startWindowDrag(e: Pick<Event, 'target' | 'stopPropagation'>) {
  const target = e.target as HTMLElement;
  if (!target.closest('button, input, a, [role="button"]')) {
    e.stopPropagation();
    getCurrentWindow().startDragging();
  }
}
