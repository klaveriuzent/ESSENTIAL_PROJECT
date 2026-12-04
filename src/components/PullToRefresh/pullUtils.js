/*
 * Pull math for PullToRefresh, kept free of React so tests/pullToRefresh.test.js can run it.
 */

/**
 * Indicator distance for a finger pulled `dy` px: half speed at first, slowing towards `max`
 * so it never runs away.
 */
export function pullDistance(dy, max = 120) {
  if (dy <= 0 || max <= 0) return 0;
  return max * (1 - Math.exp((-0.5 * dy) / max));
}

/**
 * The indicator's state.
 * 'idle' | 'pull' (not far enough yet) | 'release' (let go to refresh) | 'refreshing' | 'done'
 */
export function pullState({ distance = 0, threshold = 64, refreshing = false, done = false }) {
  if (refreshing) return 'refreshing';
  if (done) return 'done';
  if (distance <= 0) return 'idle';
  return distance >= threshold ? 'release' : 'pull';
}

/** Share of the way to the threshold, 0..1 (drives the arrow / spinner rotation). */
export const pullProgress = (distance, threshold = 64) => (threshold > 0 ? Math.min(1, Math.max(0, distance / threshold)) : 0);
