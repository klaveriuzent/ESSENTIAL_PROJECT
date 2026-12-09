/*
 * Small helpers for FloatButton.BackTop, kept free of React so tests/core/floatButton.test.js can run them.
 */

/** Ease in-out (cubic) for t in 0..1. */
export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Scroll position at `elapsed` ms of a `duration` ms scroll from `from` to 0. */
export function scrollAt(from: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) return 0;
  return from * (1 - easeInOut(Math.max(0, elapsed) / duration));
}

/** Flex direction for a group's items: they open away from the main button. */
export const GROUP_DIRECTION = {
  top: 'flex-col-reverse',
  bottom: 'flex-col',
  left: 'flex-row-reverse',
  right: 'flex-row',
} as const;

/** Offset the hidden items slide in from (toward the main button). */
export const GROUP_HIDDEN_SHIFT = {
  top: 'translate-y-2',
  bottom: '-translate-y-2',
  left: 'translate-x-2',
  right: '-translate-x-2',
} as const;
