/*
 * Slide math for Carousel, kept free of React so tests/core/carousel.test.js can run it.
 *
 * With `infinite` the scrolling track holds a copy of the last slide before the first and a copy of
 * the first after the last: [last', 0, 1, ..., n-1, first']. Going past an end slides onto the copy,
 * then jumps without animation to the real slide, so the move always looks one step long.
 */

/** Index wrapped into 0..n-1 (-1 -> n-1, n -> 0). */
export const wrap = (i: number, n: number): number => (n > 0 ? ((i % n) + n) % n : 0);

/**
 * Where a move to `target` (may be -1 or n when looping) ends up.
 * Returns null when nothing should happen; otherwise { index, pos } with `pos` the track position
 * to animate to (a copy slot when crossing an end of a loop).
 */
export function plan(
  target: number,
  { current, count, loop }: { current: number; count: number; loop?: boolean },
): { index: number; pos: number } | null {
  if (count < 2) return null;
  if (!loop && (target < 0 || target >= count)) return null;
  const index = wrap(target, count);
  if (index === current && target === current) return null;
  if (!loop) return { index, pos: index };
  // stay within one step of the copies: -1 -> slot 0 (copy of last), n -> slot n+1 (copy of first)
  const pos = target < 0 ? 0 : target >= count ? count + 1 : target + 1;
  return { index, pos };
}

/** Track position at rest for slide `index`: past the leading copy when looping. */
export const restPos = (index: number, loop?: boolean): number => (loop ? index + 1 : index);

/**
 * Swipe outcome from the drag distance (px, negative = dragged left) and the viewport width:
 * 1 = next, -1 = previous, 0 = snap back. A short flick counts once it passes 15% of the width
 * (at most 60px).
 */
export function swipeDirection(dx: number, width: number): 1 | -1 | 0 {
  const threshold = Math.min(60, Math.max(20, width * 0.15));
  if (Math.abs(dx) < threshold) return 0;
  return dx < 0 ? 1 : -1;
}
