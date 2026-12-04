/*
 * Size math for Splitter, kept free of React so tests/splitter.test.js can run it.
 * All sizes here are pixels along the splitter's direction.
 */

/** A size prop in px: 240, '240px' or '30%' (of `total`); empty = null (no size given). */
export function parseSize(value, total) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return value;
  const s = String(value).trim();
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return s.endsWith('%') ? (n / 100) * total : n;
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** Limits per panel in px: { min: [...], max: [...] }. */
export function limitsOf(panels, total) {
  return {
    min: panels.map((p) => Math.max(0, parseSize(p.min, total) ?? 0)),
    max: panels.map((p) => parseSize(p.max, total) ?? Infinity),
  };
}

/**
 * Makes sizes fit `total` within each panel's limits: the difference is spread over the panels
 * that can still grow / shrink, a few rounds so a clamped panel passes its share on.
 * `locked` panels (e.g. collapsed ones) keep their size.
 */
export function fit(sizes, total, min, max, locked = []) {
  const out = sizes.map((s, i) => (locked[i] ? s : clamp(s, min[i], max[i])));
  for (let round = 0; round < 8; round++) {
    const diff = total - out.reduce((a, b) => a + b, 0);
    if (Math.abs(diff) < 0.5) break;
    const open = out.map((s, i) => !locked[i] && (diff > 0 ? s < max[i] : s > min[i]));
    const count = open.filter(Boolean).length;
    if (!count) break;
    out.forEach((s, i) => {
      if (open[i]) out[i] = clamp(s + diff / count, min[i], max[i]);
    });
  }
  return out;
}

/** Starting sizes: given sizes as stated, the rest share what is left equally. */
export function initialSizes(panels, total) {
  const given = panels.map((p) => parseSize(p.size ?? p.defaultSize, total));
  const used = given.reduce((a, s) => a + (s ?? 0), 0);
  const free = given.filter((s) => s === null).length;
  const share = free ? Math.max(0, total - used) / free : 0;
  const { min, max } = limitsOf(panels, total);
  return fit(
    given.map((s) => s ?? share),
    total,
    min,
    max
  );
}

/**
 * Drags divider `i` (between panel i and i + 1) by `delta` px. Only those two panels change, and
 * each stays within its limits; their total stays the same.
 */
export function moveDivider(sizes, i, delta, min, max) {
  const a = sizes[i];
  const b = sizes[i + 1];
  const pair = a + b;
  let na = clamp(a + delta, min[i], max[i]);
  let nb = pair - na;
  if (nb < min[i + 1]) nb = min[i + 1];
  if (nb > max[i + 1]) nb = max[i + 1];
  na = pair - nb;
  const out = [...sizes];
  out[i] = na;
  out[i + 1] = nb;
  return out;
}

/** Scales sizes to a new total (the container was resized), then fits them to the limits. */
export function rescale(sizes, total, min, max, locked = []) {
  const sum = sizes.reduce((a, b) => a + b, 0);
  if (!sum) return sizes;
  const factor = total / sum;
  return fit(
    sizes.map((s, i) => (locked[i] ? s : s * factor)),
    total,
    min,
    max,
    locked
  );
}

/**
 * Collapses panel `i` to 0, giving its space to the neighbour on the side of divider `toward`
 * (the panel at i + 1 for 'end', i - 1 for 'start'). Returns the new sizes.
 */
export function collapse(sizes, i, neighbour) {
  const out = [...sizes];
  out[neighbour] += out[i];
  out[i] = 0;
  return out;
}

/** Restores panel `i` to `size`, taking the space back from `neighbour` (never below its min). */
export function expand(sizes, i, size, neighbour, min) {
  const out = [...sizes];
  const take = Math.min(size, out[neighbour] - (min[neighbour] ?? 0));
  out[neighbour] -= Math.max(0, take);
  out[i] = Math.max(0, take);
  return out;
}
