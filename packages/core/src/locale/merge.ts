const isPlain = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/**
 * Merges locale layers left to right. Plain-object values (e.g. FilterBar `ops`, RangePicker
 * `presets`) merge one level deep, so overriding one entry keeps the others.
 * @param layers Locale objects, later wins.
 */
export function mergeLocale(...layers: (Record<string, unknown> | null | undefined)[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [k, v] of Object.entries(layer)) {
      if (v === undefined) continue;
      const prev = out[k];
      out[k] = isPlain(v) && isPlain(prev) ? { ...prev, ...v } : v;
    }
  }
  return out;
}
