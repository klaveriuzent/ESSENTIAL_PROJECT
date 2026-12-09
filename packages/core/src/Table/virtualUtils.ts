/*
 * Row windowing for Table `virtual`: which rows to render for a scroll position. Pure, so
 * tests/core/tableVirtual.test.js can run it.
 */

/** Running offsets: offsets[i] = top of item i, offsets[n] = total height. */
export function buildOffsets(heights: ArrayLike<number>): Float64Array {
  const offsets = new Float64Array(heights.length + 1);
  for (let i = 0; i < heights.length; i++) offsets[i + 1] = offsets[i] + heights[i];
  return offsets;
}

/** Index of the item that contains position y (binary search; clamps to the list). */
export function indexAt(offsets: ArrayLike<number>, y: number): number {
  const n = offsets.length - 1;
  if (n <= 0) return 0;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (offsets[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Items to render for a viewport: [start, end) plus `overscan` items on both sides, and the
 * spacer heights above and below them.
 */
export function visibleRange(
  offsets: ArrayLike<number>,
  scrollTop: number,
  viewport: number,
  overscan = 8,
): { start: number; end: number; top: number; bottom: number } {
  const n = offsets.length - 1;
  if (n <= 0) return { start: 0, end: 0, top: 0, bottom: 0 };
  const first = indexAt(offsets, Math.max(0, scrollTop));
  const last = indexAt(offsets, Math.max(0, scrollTop + viewport));
  const start = Math.max(0, first - overscan);
  const end = Math.min(n, last + 1 + overscan);
  return { start, end, top: offsets[start], bottom: offsets[n] - offsets[end] };
}

/** Estimated height for rows not measured yet: the average of the measured ones, else the fallback. */
export function averageHeight(cache: Map<unknown, number>, fallback: number): number {
  if (!cache.size) return fallback;
  let sum = 0;
  for (const h of cache.values()) sum += h;
  return sum / cache.size;
}
