const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;

/**
 * Merges locale layers left to right. Plain-object values (e.g. FilterBar `ops`, RangePicker
 * `presets`) merge one level deep, so overriding one entry keeps the others.
 * @param {...(Record<string, any> | null | undefined)} layers Locale objects, later wins.
 * @returns {Record<string, any>}
 */
export function mergeLocale(...layers) {
  const out = {};
  for (const layer of layers) {
    if (!layer) continue;
    for (const [k, v] of Object.entries(layer)) {
      if (v === undefined) continue;
      out[k] = isPlain(v) && isPlain(out[k]) ? { ...out[k], ...v } : v;
    }
  }
  return out;
}
