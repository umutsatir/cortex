// Hybrid logical clock: wall-clock milliseconds plus a counter, so every change this device
// makes gets a timestamp greater than every one it has made or seen, even when the system
// clock jumps back. Encoded timestamps sort as strings; the device id breaks ties.

export interface Hlc {
  ms: number;
  counter: number;
  node: string;
}

const pad = (n: number, width: number) => n.toString().padStart(width, '0');

export const encodeHlc = ({ ms, counter, node }: Hlc) => `${pad(ms, 15)}-${pad(counter, 5)}-${node}`;

export function decodeHlc(s: string): Hlc {
  const [ms, counter, node] = s.split('-');
  return { ms: Number(ms), counter: Number(counter), node };
}

/** The clock for a local change at `now`. */
export function tickHlc(clock: Hlc, now: number): Hlc {
  return now > clock.ms ? { ...clock, ms: now, counter: 0 } : { ...clock, counter: clock.counter + 1 };
}

/** The clock after seeing `remote` (from another device) at `now`: past both. */
export function receiveHlc(clock: Hlc, remote: Hlc, now: number): Hlc {
  const ms = Math.max(now, clock.ms, remote.ms);
  let counter = 0;
  if (ms === clock.ms && ms === remote.ms) counter = Math.max(clock.counter, remote.counter) + 1;
  else if (ms === clock.ms) counter = clock.counter + 1;
  else if (ms === remote.ms) counter = remote.counter + 1;
  return { ms, counter, node: clock.node };
}

/** A device id for the clock: hex, so it never contains the `-` separator. */
export const newHlcNode = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);
