/*
 * Plain math for Funnel, Waterfall, Gauge, Heatmap and DualAxes (no JSX, so node:test can import it).
 */
import { alignedAxis } from './chartAxis.ts';
import { niceTicks, toNumber } from './chartUtils.ts';

/** Data rows a chart reads by field name. */
export type ChartRows = readonly (object | null | undefined)[] | null | undefined;
type Row = Record<string, unknown> | null | undefined;
const rowsOf = (data: ChartRows): readonly Row[] => (Array.isArray(data) ? data : []) as readonly Row[];

/** A funnel stage from funnelStages(). */
export interface FunnelStage {
  name: string;
  value: number | null;
  compare: number | null;
  ofFirst: number | null;
  fromPrev: number | null;
  compareOfFirst: number | null;
  compareFromPrev: number | null;
}

/** A waterfall bar from waterfallBars(): value is the change (or the total), start / end the bar's ends. */
export interface WaterfallBar {
  name: string;
  kind: 'rise' | 'fall' | 'total';
  start: number;
  end: number;
  value: number;
}

/** A gauge range as given: the band ends at `to`. */
export interface GaugeRange {
  to: number;
  color?: string;
  label?: string;
}

/** A gauge band from gaugeBands(). */
export interface GaugeBand {
  from: number;
  to: number;
  color?: string;
  label?: string;
}

/** A day cell of calendarCells(). */
export interface CalendarCell {
  day: number;
  col: number;
  row: number;
  value: number | null;
}

const nf = new Map<string, Intl.NumberFormat>();
/** Number in the given locale (en-US by default), grouped, at most 2 decimals; compact from 10,000. */
export function formatLocaleNumber(value: number | null | undefined, locale = 'en-US', compact = false): string {
  if (value == null || !Number.isFinite(value)) return '';
  const key = `${locale}|${compact && Math.abs(value) >= 10000}`;
  if (!nf.has(key)) {
    nf.set(key, new Intl.NumberFormat(locale, compact && Math.abs(value) >= 10000 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: 2 }));
  }
  return nf.get(key)!.format(value);
}

/** Percent text: 0.785 -> "78.5%" (one decimal under 10%, none from 10% up). */
export function formatPercent(ratio: number | null | undefined, locale = 'en-US'): string {
  if (ratio == null || !Number.isFinite(ratio)) return '';
  const p = ratio * 100;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: Math.abs(p) < 10 ? 1 : 0 }).format(p)}%`;
}

// ---------------------------------------------------------------------------------------------
// Funnel

/**
 * Funnel stages from rows: [{ name, value, ofFirst, fromPrev }] in data order. ofFirst = value / first
 * stage value, fromPrev = value / previous stage value (null for the first stage or a 0 previous).
 * With `compareField`, each stage also gets `compare` (the value of the second series) and its ratios.
 */
export function funnelStages(data: ChartRows, xField: string, yField: string, compareField?: string | null): FunnelStage[] {
  const rows = rowsOf(data);
  const stages: { name: string; value: number | null; compare: number | null }[] = [];
  const index = new Map<string, number>();
  for (const row of rows) {
    const name = row?.[xField];
    if (name == null) continue;
    const key = String(name);
    if (!index.has(key)) {
      index.set(key, stages.length);
      stages.push({ name: key, value: null, compare: null });
    }
    const s = stages[index.get(key)!];
    const v = toNumber(row![yField]);
    if (v != null) s.value = (s.value ?? 0) + v;
    if (compareField) {
      const c = toNumber(row![compareField]);
      if (c != null) s.compare = (s.compare ?? 0) + c;
    }
  }
  const ratio = (a: number | null, b: number | null | undefined) => (a == null || !b ? null : a / b);
  const first = stages[0]?.value;
  const firstC = stages[0]?.compare;
  return stages.map((s, i) => ({
    ...s,
    ofFirst: ratio(s.value, first),
    fromPrev: i ? ratio(s.value, stages[i - 1].value) : null,
    compareOfFirst: compareField ? ratio(s.compare, firstC) : null,
    compareFromPrev: compareField && i ? ratio(s.compare, stages[i - 1].compare) : null,
  }));
}

/** Index into a ramp of `length` steps for stage i of n, spread evenly (n = 1 -> the first step). */
export const rampIndex = (i: number, n: number, length: number): number => (n <= 1 ? 0 : Math.round((i * (length - 1)) / (n - 1)));

// ---------------------------------------------------------------------------------------------
// Waterfall

/**
 * Waterfall bars from rows. A row's type is 'total' or 'subtotal' (from typeField), anything else is
 * a change. A total with a value starts the running sum at that value; a total / subtotal without a
 * value shows the running sum so far. Returns [{ name, kind: 'rise' | 'fall' | 'total', start, end,
 * value }] where value is the change (or the total) and start / end are the bar's ends.
 */
export function waterfallBars(data: ChartRows, xField: string, yField: string, typeField = 'type'): WaterfallBar[] {
  let running = 0;
  const bars: WaterfallBar[] = [];
  for (const row of rowsOf(data)) {
    const name = row?.[xField];
    if (name == null) continue;
    const type = row![typeField];
    const v = toNumber(row![yField]);
    if (type === 'total' || type === 'subtotal') {
      if (v != null && type === 'total') running = v;
      bars.push({ name: String(name), kind: 'total', start: 0, end: running, value: running });
    } else {
      const d = v ?? 0;
      bars.push({ name: String(name), kind: d < 0 ? 'fall' : 'rise', start: running, end: running + d, value: d });
      running += d;
    }
  }
  return bars;
}

/** [min, max] covering every bar end and 0. */
export function waterfallDomain(bars: readonly { start: number; end: number }[]): [number, number] {
  let lo = 0;
  let hi = 0;
  for (const b of bars) {
    lo = Math.min(lo, b.start, b.end);
    hi = Math.max(hi, b.start, b.end);
  }
  return [lo, hi];
}

// ---------------------------------------------------------------------------------------------
// Gauge

/** The gauge sweeps 240°: from -120° (min) to +120° (max), clockwise from 12 o'clock, in radians. */
export const GAUGE_START = (-2 * Math.PI) / 3;
export const GAUGE_END = (2 * Math.PI) / 3;

/** Angle of a value on the gauge, clamped to its ends. */
export function gaugeAngle(value: number, min: number, max: number): number {
  if (!(max > min)) return GAUGE_START;
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return GAUGE_START + t * (GAUGE_END - GAUGE_START);
}

/**
 * Bands from `ranges` ([{ to, color?, label? }], ascending): [{ from, to, color, label }], clipped to
 * min..max; the last band always reaches max.
 */
export function gaugeBands(ranges: readonly (GaugeRange | null | undefined)[] | null | undefined, min: number, max: number): GaugeBand[] {
  const list = (ranges ?? []).filter((r): r is GaugeRange => Number.isFinite(r?.to)).sort((a, b) => a.to - b.to);
  const bands: GaugeBand[] = [];
  let from = min;
  for (const r of list) {
    const to = Math.min(max, r.to);
    if (to <= from) continue;
    bands.push({ from, to, color: r.color, label: r.label });
    from = to;
    if (from >= max) break;
  }
  if (bands.length && from < max) bands[bands.length - 1].to = max;
  return bands;
}

/** The band that holds `value` (the first band below min, the last above max), or null without bands. */
export function bandOf<B extends { to: number }>(bands: readonly B[], value: number | null | undefined): B | null {
  if (!bands.length || value == null) return null;
  return bands.find((b) => value <= b.to) ?? bands[bands.length - 1];
}

// ---------------------------------------------------------------------------------------------
// Heatmap

/**
 * Grid from rows: { xs, ys, cells: Map("x|y" -> value), min, max } with x and y categories in
 * first-seen order (or the given order lists). Duplicate x + y rows are summed.
 */
export function heatGrid(
  data: ChartRows,
  xField: string,
  yField: string,
  valueField: string,
  xOrder?: readonly unknown[] | null,
  yOrder?: readonly unknown[] | null,
): { xs: string[]; ys: string[]; cells: Map<string, number>; min: number; max: number } {
  const xs = xOrder ? xOrder.map(String) : [];
  const ys = yOrder ? yOrder.map(String) : [];
  const cells = new Map<string, number>();
  let min = Infinity;
  let max = -Infinity;
  for (const row of rowsOf(data)) {
    const x = row?.[xField];
    const y = row?.[yField];
    if (x == null || y == null) continue;
    const xk = String(x);
    const yk = String(y);
    if (!xOrder && !xs.includes(xk)) xs.push(xk);
    if (!yOrder && !ys.includes(yk)) ys.push(yk);
    const v = toNumber(row![valueField]);
    if (v == null) continue;
    const key = `${xk}|${yk}`;
    cells.set(key, (cells.get(key) ?? 0) + v);
  }
  for (const v of cells.values()) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!cells.size) [min, max] = [0, 0];
  return { xs, ys, cells, min, max };
}

/** Bucket 0..steps-1 of a value in [min, max] (equal-width buckets; max lands in the last one). */
export function bucketOf(value: number | null | undefined, min: number, max: number, steps: number): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  if (!(max > min)) return value > 0 ? steps - 1 : 0;
  const t = (value - min) / (max - min);
  return Math.min(steps - 1, Math.max(0, Math.floor(t * steps)));
}

/** Bucket boundaries for the legend: steps + 1 values from min to max. */
export function bucketEdges(min: number, max: number, steps: number): number[] {
  return Array.from({ length: steps + 1 }, (_, i) => min + ((max - min) * i) / steps);
}

const DAY = 86400000;
/** Day number (UTC days since 1970-01-01) of a Date or 'YYYY-MM-DD' string; null when unreadable. */
export function dayNumber(d: unknown): number | null {
  if (d instanceof Date) return Number.isNaN(d.getTime()) ? null : Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
  const m = typeof d === 'string' && d.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY);
}
/** UTC Date of a day number. */
export const dayDate = (n: number): Date => new Date(n * DAY);
/** Weekday 0 (Sunday)..6 of a day number. */
export const weekdayOf = (n: number): number => (((n + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday

/**
 * Calendar heatmap layout (weeks as columns, weekdays as rows) for the days from..to:
 * { weeks, cells: [{ day, col, row, value }], months: [{ col, month, year }] }.
 * firstDay: 0 = Sunday rows first, 1 = Monday first.
 */
export function calendarCells(
  values: ReadonlyMap<number, number | null | undefined>,
  from: number,
  to: number,
  firstDay = 1,
): { weeks: number; cells: CalendarCell[]; months: { col: number; month: number; year: number }[] } {
  const start = from;
  const lead = (weekdayOf(start) - firstDay + 7) % 7;
  const cells: CalendarCell[] = [];
  const months: { col: number; month: number; year: number }[] = [];
  let lastMonth = -1;
  for (let day = start; day <= to; day++) {
    const offset = day - start + lead;
    const col = Math.floor(offset / 7);
    const row = offset % 7;
    const date = dayDate(day);
    const month = date.getUTCMonth();
    if (month !== lastMonth) {
      // label a month on the first column that starts in it
      months.push({ col: row === 0 ? col : col + 1, month, year: date.getUTCFullYear() });
      lastMonth = month;
    }
    cells.push({ day, col, row, value: values.get(day) ?? null });
  }
  const weeks = cells.length ? cells[cells.length - 1].col + 1 : 0;
  return { weeks, cells, months: months.filter((m, i) => i === 0 || m.col > months[i - 1].col) };
}

// ---------------------------------------------------------------------------------------------
// Dual axes

/**
 * Two value scales that share the gridlines: both get the same number of ticks, each from 0 (or its
 * minimum when negative) to a nice maximum, so gridline k means tick k on both axes.
 * (DualAxes itself uses valueAxis / alignedAxis from chartAxis.js, which add the yAxis options.)
 */
export function dualTicks(leftDomain: readonly [number, number], rightDomain: readonly number[], count = 5): { left: number[]; right: number[] } {
  const left = niceTicks(leftDomain[0], leftDomain[1], count);
  return { left, right: alignedAxis(rightDomain, null, left.length).ticks };
}
