import { useSyncExternalStore } from 'react';

const MINUTE_MS = 60_000;

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, MINUTE_MS);
  return () => window.clearInterval(id);
}

// Whole minutes since the epoch: stays equal within a minute, so React re-renders only
// when the clock actually moves on.
const currentMinute = () => Math.floor(Date.now() / MINUTE_MS);

/** The current time to the minute, re-checked every minute. */
export function useNow(): Date {
  return new Date(useSyncExternalStore(subscribe, currentMinute) * MINUTE_MS);
}
