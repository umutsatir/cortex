// Fixed colours that stay the same in light and dark mode, so they aren't theme tokens.
import type { Priority } from '../types';

/** Priority flag colours: red, amber, green. */
export const PRIORITY_COLOR: Record<Priority, string> = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#10B981',
};

/** Pale backgrounds behind an active priority chip. */
export const PRIORITY_WASH: Record<Priority, string> = {
  high: '#FEE2E2',
  medium: '#FEF3C7',
  low: '#D1FAE5',
};

/** Inline error messages (e.g. a failed calendar connection). */
export const ERROR_COLOR = '#EF4444';
/** Something needs attention soon: a due date close by, an account needing a look. */
export const ATTENTION_COLOR = '#F59E0B';
