/*
 * Gesture math for SwipeAction, kept free of React so tests/swipeAction.test.js can run it.
 *
 * Offsets: x > 0 means the content moved right, which uncovers the LEFT actions;
 * x < 0 uncovers the RIGHT actions.
 */

/**
 * Rubber band: past `limit` the content keeps following the finger, but slower and slower.
 * Inside the limit it moves 1:1.
 */
export function resist(x, limit) {
  const a = Math.abs(x);
  if (limit <= 0) return x / 4;
  if (a <= limit) return x;
  const over = a - limit;
  return Math.sign(x) * (limit + over / (1 + over / limit));
}

/** Clamps x to the sides that have actions (no actions on a side = no movement towards it, only a nudge). */
export function allowedOffset(x, { left, right }) {
  if (x > 0 && left <= 0) return Math.min(x, 0) + resist(x, 0) * 0.25;
  if (x < 0 && right <= 0) return Math.max(x, 0) + resist(x, 0) * 0.25;
  return x;
}

/**
 * Where a released swipe settles.
 * @param {number} x         offset at release
 * @param {number} velocity  px per ms, positive = moving right
 * @param {{ left?: number, right?: number, width?: number, fullSwipe?: { left?: boolean, right?: boolean }, fullRatio?: number }} o
 *        left, right: widths of the action groups, width: row width,
 *        fullSwipe: { left, right } booleans, fullRatio: share of the width (0.6)
 * @returns {{ type: 'close' } | { type: 'open', side: 'left'|'right' } | { type: 'trigger', side }}
 */
export function settle(x, velocity, { left = 0, right = 0, width = 0, fullSwipe = {}, fullRatio = 0.6 }) {
  const side = x > 0 ? 'left' : x < 0 ? 'right' : null;
  if (!side) return { type: 'close' };
  const size = side === 'left' ? left : right;
  if (size <= 0) return { type: 'close' };
  const a = Math.abs(x);
  const dir = Math.sign(x);
  if (fullSwipe[side] && width > 0 && a >= width * fullRatio) return { type: 'trigger', side };
  // a flick in the opening direction opens; a flick back closes
  const flick = Math.abs(velocity) > 0.5;
  if (flick && Math.sign(velocity) === dir && a > 16) return { type: 'open', side };
  if (flick && Math.sign(velocity) === -dir) return { type: 'close' };
  return a >= size / 2 ? { type: 'open', side } : { type: 'close' };
}

/**
 * True once the drag is past the full-swipe point (the outer action takes the whole row).
 * @type {(x: number, o: { width?: number, fullSwipe?: { left?: boolean, right?: boolean }, fullRatio?: number }) => boolean}
 */
export const isFullSwipe = (x, { width = 0, fullSwipe = {}, fullRatio = 0.6 }) =>
  width > 0 && Math.abs(x) >= width * fullRatio && !!fullSwipe[x > 0 ? 'left' : 'right'];

/**
 * Decides what a pointer move is: 'horizontal' (a swipe), 'vertical' (a scroll, let it go) or null
 * (not enough movement yet).
 */
export function gestureAxis(dx, dy, slop = 8) {
  if (Math.abs(dx) < slop && Math.abs(dy) < slop) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
}

/** Speed of the last part of a drag from [{ x, t }] samples, px per ms. */
export function velocityOf(samples, key = 'x', window = 100) {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = samples[0];
  for (let i = samples.length - 2; i >= 0; i--) {
    first = samples[i];
    if (last.t - samples[i].t >= window) break;
  }
  const dt = last.t - first.t;
  return dt > 0 ? (last[key] - first[key]) / dt : 0;
}
