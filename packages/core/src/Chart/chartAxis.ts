/*
 * Value axis range for the cartesian charts (no JSX, so node:test can import it).
 *
 * Every chart takes the same option object for its value axis:
 *   { min?: number, max?: number, zero?: boolean = true, nice?: boolean = true }
 * - zero: the axis includes 0. false fits the axis to the data, for values in a narrow band
 *   (attendance 93–97%, an exchange rate, a temperature) that would otherwise draw as flat lines.
 * - min / max: fixed ends. They win over `zero` and over the data.
 * - nice: ends taken from the data are rounded outward to a tick step; false keeps them at the
 *   data's extremes. A min / max that was set is never rounded.
 * - Bar-length marks (columns, bars, waterfall steps) always keep 0 on the axis (`baseline`): a bar
 *   cut off above 0 makes small differences look large. There `zero` is ignored and min / max can
 *   only widen the axis (min <= 0 <= max).
 * Values outside the range are clipped at the edge of the plot; tooltips and the hidden data
 * table still show the real value.
 */

/** Value axis options a chart takes (see above). */
export interface AxisOptions {
  min?: number;
  max?: number;
  zero?: boolean;
  nice?: boolean;
}

/** A computed value axis: its ends, the tick values and the tick step. */
export interface ValueAxis {
  min: number;
  max: number;
  ticks: number[];
  step: number;
}

/** [lo, hi] of an axis before rounding, and which ends were fixed by min / max. */
export interface AxisDomain {
  lo: number;
  hi: number;
  fixedLo: boolean;
  fixedHi: boolean;
  nice: boolean;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Round tick step near `raw`: 1, 2, 2.5 or 5 times a power of ten. */
export function niceStep(raw: number): number {
  if (!(raw > 0) || !Number.isFinite(raw)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const f = raw / power;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * power;
}

const decimalsOf = (step: number) => Math.max(0, -Math.floor(Math.log10(step)) + 1);
const round = (v: number, decimals: number) => Number(v.toFixed(decimals));
/** Drops floating-point noise: 0.1 + 0.2 -> 0.3. */
const clean = (v: number) => Number(v.toPrecision(12));

/** The option object from a chart prop: anything that is not an object means "defaults". */
export function axisOptions(axis?: unknown): { min: number | null; max: number | null; zero: boolean; nice: boolean } {
  const a: { min?: unknown; max?: unknown; zero?: unknown; nice?: unknown } = axis && typeof axis === 'object' ? axis : {};
  return {
    min: finite(a.min) ? a.min : null,
    max: finite(a.max) ? a.max : null,
    zero: a.zero !== false,
    nice: a.nice !== false,
  };
}

/** [lo, hi] before rounding: data extent, 0 when `zero`, then the fixed ends. */
export function axisDomain(
  values: Iterable<unknown> | null | undefined,
  axis?: AxisOptions | boolean | null,
  { baseline = false }: { baseline?: boolean } = {},
): AxisDomain {
  const o = axisOptions(axis);
  let dlo = Infinity;
  let dhi = -Infinity;
  for (const v of values ?? []) {
    if (!finite(v)) continue;
    if (v < dlo) dlo = v;
    if (v > dhi) dhi = v;
  }
  const empty = dlo > dhi;
  if (empty) dlo = dhi = 0;
  const zero = baseline || o.zero;
  let lo = o.min ?? (zero ? Math.min(0, dlo) : dlo);
  let hi = o.max ?? (zero ? Math.max(0, dhi) : dhi);
  if (baseline) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  const fixedLo = o.min != null && lo === o.min;
  const fixedHi = o.max != null && hi === o.max;
  if (lo > hi) [lo, hi] = [hi, lo];
  if (lo === hi) {
    // one value (or min === max): open a band around it, moving only the ends that are not fixed
    const pad = Math.abs(lo) * 0.05 || 1;
    if (!fixedHi) hi += pad;
    else if (!fixedLo) lo -= pad;
    else hi += pad;
    if (!fixedLo && !fixedHi && !zero) lo -= pad;
  }
  return { lo, hi, fixedLo, fixedHi, nice: o.nice };
}

/**
 * The value axis: { min, max, ticks, step }. Ticks are the multiples of a nice step inside
 * [min, max]; with the defaults (zero, nice) this matches niceTicks(min(0, data), max(0, data)).
 *
 *   valueAxis([93.2, 96.8], { zero: false })  -> { min: 93, max: 97, ticks: [93, 94, 95, 96, 97] }
 *   valueAxis([93.2, 96.8])                   -> { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] }
 *   valueAxis([93.2, 96.8], { zero: false, max: 100 }) -> { min: 92, max: 100, ticks: [92, 94, .., 100] }
 */
export function valueAxis(
  values: Iterable<unknown> | null | undefined,
  axis?: AxisOptions | boolean | null,
  { baseline = false, count = 5 }: { baseline?: boolean; count?: number } = {},
): ValueAxis {
  const d = axisDomain(values, axis, { baseline });
  const step = niceStep((d.hi - d.lo) / Math.max(1, count - 1));
  const decimals = decimalsOf(step);
  const lo = d.fixedLo || !d.nice ? d.lo : round(Math.floor(d.lo / step + 1e-9) * step, decimals);
  const hi = d.fixedHi || !d.nice ? d.hi : round(Math.ceil(d.hi / step - 1e-9) * step, decimals);
  const ticks: number[] = [];
  for (let k = Math.ceil(lo / step - 1e-9); k * step <= hi + step * 1e-9; k++) ticks.push(round(k * step, decimals));
  if (ticks.length < 2) ticks.splice(0, ticks.length, clean(lo), clean(hi)); // a range narrower than one step
  return { min: lo, max: hi, ticks, step };
}

/** Pixel position of a value on an axis from `from` (at min) to `to` (at max). Not clamped. */
export const scaleOf = (axis: { min: number; max: number }, from: number, to: number): ((v: number) => number) => {
  const span = axis.max - axis.min || 1;
  return (v) => from + ((v - axis.min) / span) * (to - from);
};

/** The value clamped into the axis range (for the edge an area fills down to, or a label). */
export const clampTo = (axis: { min: number; max: number }, v: number): number => Math.min(axis.max, Math.max(axis.min, v));

/**
 * Right axis of DualAxes: `count` ticks on the same gridlines as the left axis. Without min / max it
 * starts at 0 (or a nice value below its minimum when `zero` is false or values are negative) and
 * takes the smallest nice step that reaches the data. A set min is the exact start; with a set max
 * and nice: false the step is (max - min) / (count - 1), so both ends are exact.
 */
export function alignedAxis(values: Iterable<unknown> | null | undefined, axis: AxisOptions | boolean | null | undefined, count: number): ValueAxis {
  const n = Math.max(2, count);
  const d = axisDomain(values, axis);
  const o = axisOptions(axis);
  if (d.fixedLo && d.fixedHi && !o.nice) {
    const step = (d.hi - d.lo) / (n - 1);
    return { min: d.lo, max: d.hi, ticks: Array.from({ length: n }, (_, i) => clean(d.lo + step * i)), step };
  }
  let step = niceStep((d.hi - d.lo) / (n - 1));
  const startOf = (s: number) => (d.fixedLo ? d.lo : d.lo === 0 ? 0 : Math.floor(d.lo / s + 1e-9) * s);
  for (let guard = 0; guard < 40 && startOf(step) + step * (n - 1) < d.hi - 1e-9; guard++) step = niceStep(step * 1.01);
  const start = startOf(step);
  const ticks = Array.from({ length: n }, (_, i) => clean(start + step * i));
  return { min: ticks[0], max: ticks[n - 1], ticks, step };
}
