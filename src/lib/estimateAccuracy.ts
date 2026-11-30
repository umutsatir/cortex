// How the Stats dialog presents estimate accuracy (actual time ÷ estimated time).

/** Within this band around 1× the estimates count as on point. */
const SLOW_ABOVE = 1.15;
const FAST_BELOW = 0.85;

/** "1.3×", or a dash while there's nothing to measure yet. */
export function formatAccuracy(accuracy: number | null): string {
  return accuracy === null ? '—' : `${accuracy.toFixed(1)}×`;
}

/** The (untranslated) sentence explaining the accuracy value. */
export function accuracyHint(accuracy: number | null): string {
  if (accuracy === null) return 'Finish a few timeboxed tasks to see this';
  if (accuracy > SLOW_ABOVE) return 'Tasks take longer than planned';
  if (accuracy < FAST_BELOW) return 'Tasks finish faster than planned';
  return 'Your estimates are on point';
}
