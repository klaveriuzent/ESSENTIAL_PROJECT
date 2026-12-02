/*
 * Plain chart math shared by Column, Line and Pie (no JSX, so node:test can import it):
 * grouping rows into series, nice axis ticks, stacking, pie angles and SVG paths.
 */

/** Series colors in their fixed order (defined in theme.css, with dark-mode steps). */
export const CHART_COLORS = Array.from({ length: 8 }, (_, i) => `var(--color-chart-${i + 1})`);

/** Color of series i: the `color` prop (one color or a list) wins over the theme palette. */
export function colorAt(i, color) {
  if (Array.isArray(color) && color.length) return color[i % color.length];
  if (typeof color === 'string' && color) return color;
  return CHART_COLORS[i % CHART_COLORS.length];
}

/** A finite number from a number or numeric string; anything else is "no value" (null). */
export function toNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Turns rows into categories (x values, first-seen order) and series (one per
 * colorField value, or one series named after yField). Duplicate x + series rows are summed;
 * a missing value stays null so lines can break there.
 */
export function groupSeries(data, xField, yField, colorField) {
  const categories = [];
  const catIndex = new Map();
  const series = [];
  const seriesIndex = new Map();
  for (const row of Array.isArray(data) ? data : []) {
    const x = row?.[xField];
    if (x == null) continue;
    const cat = String(x);
    if (!catIndex.has(cat)) {
      catIndex.set(cat, categories.length);
      categories.push(cat);
    }
    const name = colorField ? String(row[colorField] ?? '') : String(yField);
    if (!seriesIndex.has(name)) {
      seriesIndex.set(name, series.length);
      series.push({ name, values: [] });
    }
    const values = series[seriesIndex.get(name)].values;
    const v = toNumber(row[yField]);
    const i = catIndex.get(cat);
    if (v != null) values[i] = (values[i] ?? 0) + v;
  }
  for (const s of series) s.values = categories.map((_, i) => s.values[i] ?? null);
  return { categories, series };
}

function niceStep(raw) {
  const power = 10 ** Math.floor(Math.log10(raw));
  const f = raw / power;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * power;
}

/** Round axis ticks covering [min, max]: niceTicks(0, 87) -> [0, 25, 50, 75, 100]. */
export function niceTicks(min, max, count = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min > max) [min, max] = [max, min];
  if (min === max) max = min + (Math.abs(min) || 1);
  const step = niceStep((max - min) / Math.max(1, count - 1));
  const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Number(v.toFixed(decimals)));
  return ticks;
}

const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

/** 12,500 (default) or 12.5K (compact, for axes that reach 10,000). */
export function formatNumber(value, compact = false) {
  if (value == null || !Number.isFinite(value)) return '';
  return compact && Math.abs(value) >= 10000 ? compactFormat.format(value) : grouped.format(value);
}

/**
 * Stacks series values per category: positives upward from 0, negatives downward.
 * Returns, per series, [low, high] for each category, or null where there is nothing to draw.
 */
export function stackValues(seriesValues) {
  const n = seriesValues[0]?.length ?? 0;
  const pos = Array(n).fill(0);
  const neg = Array(n).fill(0);
  return seriesValues.map((values) =>
    values.map((v, i) => {
      if (!v) return null;
      if (v > 0) return [pos[i], (pos[i] += v)];
      return [(neg[i] += v), neg[i] - v];
    })
  );
}

/** Data range of the plotted values, always including 0 so columns grow from a real baseline. */
export function extent(values) {
  let lo = 0;
  let hi = 0;
  for (const v of values) {
    if (v == null) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

/** Show every n-th x label so labels of about `labelWidth` px don't overlap. */
export function labelStep(count, plotWidth, labelWidth) {
  if (count <= 1 || plotWidth <= 0) return 1;
  return Math.max(1, Math.ceil((count * (labelWidth + 12)) / plotWidth));
}

/** Rough width of 12px text: enough to size axis margins and skip crowded labels. */
export const textWidth = (text) => String(text ?? '').length * 6.6;

/** Index runs without gaps: [1, null, 3, 4] -> [[0], [2, 3]] (a line breaks at missing values). */
export function segmentsOf(values) {
  const runs = [];
  let run = null;
  values.forEach((v, i) => {
    if (v == null) run = null;
    else {
      if (!run) runs.push((run = []));
      run.push(i);
    }
  });
  return runs;
}

const f = (n) => Math.round(n * 100) / 100;

/**
 * SVG path through points [[x, y], ...]. With `smooth`, a monotone curve: it never overshoots
 * between points, so a smooth line doesn't invent peaks or dips that are not in the data.
 */
export function linePath(points, smooth = false) {
  if (!points.length) return '';
  const n = points.length;
  if (n < 3 || !smooth) return points.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');
  const dx = [];
  const slope = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1][0] - points[i][0];
    slope[i] = (points[i + 1][1] - points[i][1]) / dx[i];
  }
  const t = [slope[0]];
  for (let i = 1; i < n - 1; i++) {
    const a = slope[i - 1];
    const b = slope[i];
    t[i] = a * b <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / a + (dx[i] + 2 * dx[i - 1]) / b);
  }
  t[n - 1] = slope[n - 2];
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const h = dx[i] / 3;
    d += `C${f(x0 + h)} ${f(y0 + t[i] * h)} ${f(x1 - h)} ${f(y1 - t[i + 1] * h)} ${f(x1)} ${f(y1)}`;
  }
  return d;
}

/**
 * Column / bar shape from x, y (top), width, height with the corners on the value end rounded
 * (top for positive values, bottom for negative) and the baseline end square.
 */
export function barPath(x, y, w, h, radius = 4, negative = false) {
  const r = Math.max(0, Math.min(radius, w / 2, h));
  if (!r) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  if (negative) {
    return `M${f(x)} ${f(y)}h${f(w)}v${f(h - r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(-(w - 2 * r))}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}Z`;
  }
  return `M${f(x)} ${f(y + h)}v${f(-(h - r))}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}h${f(w - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - r)}Z`;
}

/** Pie slices from values: clockwise from 12 o'clock, in radians. Zero / negative values are skipped. */
export function pieSlices(values) {
  const total = values.reduce((sum, v) => sum + (v > 0 ? v : 0), 0);
  const slices = [];
  if (!total) return { total, slices };
  let angle = 0;
  values.forEach((v, index) => {
    if (!(v > 0)) return;
    const sweep = (v / total) * Math.PI * 2;
    slices.push({ index, value: v, percent: v / total, startAngle: angle, endAngle: angle + sweep });
    angle += sweep;
  });
  return { total, slices };
}

const at = (cx, cy, r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];

/** SVG path of a pie slice (r0 = 0) or donut segment (r0 > 0); a full circle is drawn too. */
export function arcPath(cx, cy, r, r0, a0, a1) {
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    const ring = (rad, sweep) =>
      `M${f(cx)} ${f(cy - rad)}A${f(rad)} ${f(rad)} 0 1 ${sweep} ${f(cx)} ${f(cy + rad)}A${f(rad)} ${f(rad)} 0 1 ${sweep} ${f(cx)} ${f(cy - rad)}Z`;
    return r0 > 0 ? ring(r, 1) + ring(r0, 0) : ring(r, 1);
  }
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = at(cx, cy, r, a0);
  const [x1, y1] = at(cx, cy, r, a1);
  const outer = `A${f(r)} ${f(r)} 0 ${large} 1 ${f(x1)} ${f(y1)}`;
  if (!(r0 > 0)) return `M${f(cx)} ${f(cy)}L${f(x0)} ${f(y0)}${outer}Z`;
  const [x2, y2] = at(cx, cy, r0, a1);
  const [x3, y3] = at(cx, cy, r0, a0);
  return `M${f(x0)} ${f(y0)}${outer}L${f(x2)} ${f(y2)}A${f(r0)} ${f(r0)} 0 ${large} 0 ${f(x3)} ${f(y3)}Z`;
}

/** Point at the middle of a slice, `distance` px from the center (used to lift a hovered slice). */
export const midPoint = (slice, distance) => at(0, 0, distance, (slice.startAngle + slice.endAngle) / 2);

/**
 * Stacked segments for Column / Bar: per series and category { lo, hi, negative, atBaseline,
 * outermost } or null. `outermost` is the segment at the end of the stack (it gets the rounded
 * corners); `atBaseline` touches 0 (no surface gap on that side).
 */
export function stackSegments(seriesValues) {
  const stacked = stackValues(seriesValues);
  return stacked.map((row) =>
    row.map((seg, i) => {
      if (!seg) return null;
      const [lo, hi] = seg;
      const negative = hi <= 0;
      const outermost = stacked.every((other) => {
        const os = other[i];
        return !os || (negative ? os[0] >= lo : os[1] <= hi);
      });
      return { lo, hi, negative, atBaseline: negative ? hi === 0 : lo === 0, outermost };
    })
  );
}

/**
 * Horizontal bar from x (left), y, width, height with the value end rounded (right for positive
 * values, left for negative) and the baseline end square.
 */
export function hbarPath(x, y, w, h, radius = 4, negative = false) {
  const r = Math.max(0, Math.min(radius, h / 2, w));
  if (!r) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;
  if (negative) {
    return `M${f(x + w)} ${f(y)}v${f(h)}h${f(-(w - r))}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(-r)}v${f(-(h - 2 * r))}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(-r)}Z`;
  }
  return `M${f(x)} ${f(y)}h${f(w - r)}a${f(r)} ${f(r)} 0 0 1 ${f(r)} ${f(r)}v${f(h - 2 * r)}a${f(r)} ${f(r)} 0 0 1 ${f(-r)} ${f(r)}h${f(-(w - r))}Z`;
}

/** Cuts text to about `maxWidth` px (12px font) with an ellipsis. */
export function truncate(text, maxWidth) {
  const s = String(text ?? '');
  if (textWidth(s) <= maxWidth) return s;
  const keep = Math.max(1, Math.floor(maxWidth / 6.6) - 1);
  return `${s.slice(0, keep)}…`;
}

/**
 * Cumulative tops for stacked areas (missing values count as 0):
 * [[1, 2], [3, null]] -> [[1, 2], [4, 2]].
 */
export function cumulate(seriesValues) {
  const sums = [];
  return seriesValues.map((values) => values.map((v, i) => (sums[i] = (sums[i] ?? 0) + (v ?? 0))));
}
