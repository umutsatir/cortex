import { useState } from 'react';

/**
 * The value, or the last non-null one it had — keeps something on screen while it
 * animates out after it's gone. Kept in state (adjusted during render, React's pattern for
 * "information from previous renders") so render never reads a ref.
 */
export function useLastPresent<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
