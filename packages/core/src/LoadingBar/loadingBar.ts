// Progress math for LoadingBar (plain .js so node:test can check it).

/** Where the bar starts when loading begins (percent). */
export const START = 8;
/** The bar never reaches this while still loading: the last stretch is left for "done". */
export const CEILING = 94;

/**
 * One trickle step: fast at first, slower and slower, never past CEILING. The real duration of a
 * request is unknown, so the bar only shows that something is happening and roughly how long.
 */
export function trickle(percent: number): number {
  if (percent >= CEILING) return percent;
  const step = percent < 20 ? 10 : percent < 50 ? 4 : percent < 80 ? 2 : 0.5;
  return Math.min(CEILING, percent + step);
}
