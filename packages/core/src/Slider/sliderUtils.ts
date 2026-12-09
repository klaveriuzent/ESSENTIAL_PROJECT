/*
 * Value math for Slider, kept free of React so tests/core/slider.test.js can run it.
 */

/** Decimal places of a number (0.25 -> 2), so step arithmetic does not leave 0.30000000000000004. */
export function decimals(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const [, frac = ''] = String(n).split('.');
  return frac.replace(/e.*$/, '').length;
}

/** Mark positions from a marks object ({ 0: '0%', 50: { label: '50%' } }), sorted and inside min..max. */
export function markValues(marks: Record<string | number, unknown> | null | undefined, min: number, max: number): number[] {
  return Object.keys(marks ?? {})
    .map(Number)
    .filter((v) => Number.isFinite(v) && v >= min && v <= max)
    .sort((a, b) => a - b);
}

/** The closest point on the step grid (min, min + step, ...), never past max. */
export function onGrid(v: number, { min, max, step }: { min: number; max: number; step?: number | null }): number {
  const c = Math.min(max, Math.max(min, v));
  if (!(step != null && step > 0)) return c;
  let k = Math.round((c - min) / step);
  if (min + k * step > max) k -= 1; // max is not on the grid when (max - min) is not a multiple of step
  return Number((min + k * step).toFixed(Math.max(decimals(step), decimals(min))));
}

/** The scale of a Slider: bounds, step (null = marks only) and mark values. */
export interface SliderScale {
  min: number;
  max: number;
  step?: number | null;
  marks?: number[];
}

/**
 * The value a pointer at `raw` picks: the nearest step-grid point or mark.
 * step = null means only the marks can be picked.
 */
export function snap(raw: number, { min, max, step, marks = [] }: SliderScale): number {
  const c = Math.min(max, Math.max(min, raw));
  const candidates = step != null && step > 0 ? [onGrid(c, { min, max, step }), ...marks] : marks;
  if (!candidates.length) return c;
  return candidates.reduce((best, v) => (Math.abs(v - c) < Math.abs(best - c) ? v : best));
}

/**
 * Keyboard move: `n` steps up (n > 0) or down from v. With step = null it moves to the next /
 * previous mark instead.
 */
export function stepFrom(v: number, n: number, { min, max, step, marks = [] }: SliderScale): number {
  if (step != null && step > 0) return onGrid(v + n * step, { min, max, step });
  if (n > 0) return marks.find((m) => m > v) ?? v;
  return [...marks].reverse().find((m) => m < v) ?? v;
}

/** Position of v on the rail, 0..100. */
export function percentOf(v: number, min: number, max: number): number {
  if (max <= min) return 0;
  return ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 100;
}

/** A slider value made safe to draw: a number, or a sorted [start, end] pair when `range`. */
export function normalize(value: unknown, { range, min }: { range?: boolean; min: number }): number | [number, number] {
  if (range) {
    const [a = min, b = a]: unknown[] = Array.isArray(value) ? value : [];
    const lo = Number.isFinite(a) ? (a as number) : min;
    const hi = Number.isFinite(b) ? (b as number) : lo;
    return lo <= hi ? [lo, hi] : [hi, lo];
  }
  const n = Array.isArray(value) ? value[0] : value;
  return Number.isFinite(n) ? (n as number) : min;
}
