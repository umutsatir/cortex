import { useState } from 'react';

/**
 * Which way `value` moved on its last change: 1 forward, -1 back, 0 before any change.
 * Lets a keyed view slide in from the side the user navigated toward.
 */
export function useChangeDirection<T extends number | string>(value: T): -1 | 0 | 1 {
  const [last, setLast] = useState({ value, dir: 0 as -1 | 0 | 1 });
  if (last.value !== value) {
    // Adjusting state during render: React re-renders before committing, so the new
    // view mounts with the new direction.
    const dir = value > last.value ? 1 : value < last.value ? -1 : 0;
    setLast({ value, dir });
    return dir;
  }
  return last.dir;
}
