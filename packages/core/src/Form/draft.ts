/*
 * Form drafts: the values of a form that is not sent yet, kept in the browser (localStorage by default)
 * so a closed tab or a crash does not lose them. Plain functions shared by every framework layer.
 */

/** The storage a draft is kept in: localStorage, sessionStorage, or anything with the same three methods. */
export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** A stored draft. */
export interface FormDraft<V = Record<string, unknown>> {
  values: V;
  /** When it was saved (ms since 1970). */
  savedAt: number;
}

const PREFIX = 'eui-form-draft:';
const VERSION = 1;

/** The storage key of a draft. */
export const draftStorageKey = (key: string): string => PREFIX + key;

/** The browser's localStorage, or null where there is none (server rendering, blocked storage). */
export function defaultDraftStorage(): DraftStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * The values without what cannot be kept as text: functions, files, blobs, DOM nodes and fields named in
 * `exclude` (passwords, attachments). Dates become ISO text.
 */
export function draftValues(values: Record<string, unknown>, exclude: readonly string[] = []): Record<string, unknown> {
  const skip = new Set(exclude);
  const clean = (v: unknown, depth: number): unknown => {
    if (depth > 20) return undefined;
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
    if (v instanceof Date) return Number.isNaN(+v) ? undefined : v.toISOString();
    if (typeof v !== 'object') return undefined;
    if ((typeof Blob !== 'undefined' && v instanceof Blob) || (typeof Node !== 'undefined' && v instanceof Node)) return undefined;
    if (Array.isArray(v)) return v.map((x) => clean(x, depth + 1)).filter((x) => x !== undefined);
    const proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null) return undefined;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) {
      const c = clean(x, depth + 1);
      if (c !== undefined) out[k] = c;
    }
    return out;
  };
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values ?? {})) {
    if (skip.has(k)) continue;
    const c = clean(v, 0);
    if (c !== undefined) out[k] = c;
  }
  return out;
}

/** Whether two value records hold the same data (as stored text). Empty strings and missing fields are equal. */
export function sameDraftValues(a: Record<string, unknown> | null | undefined, b: Record<string, unknown> | null | undefined): boolean {
  const norm = (r: Record<string, unknown> | null | undefined) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(draftValues(r ?? {})).sort(([x], [y]) => x.localeCompare(y))) {
      if (v === '' || v === null || (Array.isArray(v) && v.length === 0)) continue;
      out[k] = v;
    }
    return JSON.stringify(out);
  };
  return norm(a) === norm(b);
}

/**
 * Reads a draft; null when there is none, it is broken, or it is older than maxAgeDays (then it is removed).
 */
export function readDraft<V = Record<string, unknown>>(storage: DraftStorage | null, key: string, { maxAgeDays = 7, now = Date.now() }: { maxAgeDays?: number; now?: number } = {}): FormDraft<V> | null {
  if (!storage || !key) return null;
  let text: string | null;
  try {
    text = storage.getItem(draftStorageKey(key));
  } catch {
    return null;
  }
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { v?: number; savedAt?: unknown; values?: unknown };
    const savedAt = Number(data.savedAt);
    const fresh = Number.isFinite(savedAt) && (maxAgeDays <= 0 || now - savedAt <= maxAgeDays * 864e5);
    if (data.v !== VERSION || !fresh || !data.values || typeof data.values !== 'object') {
      clearDraft(storage, key);
      return null;
    }
    return { values: data.values as V, savedAt };
  } catch {
    clearDraft(storage, key);
    return null;
  }
}

/** Saves a draft; returns the time it was saved, or null when the storage refused (full, blocked). */
export function writeDraft(storage: DraftStorage | null, key: string, values: Record<string, unknown>, { exclude = [], now = Date.now() }: { exclude?: readonly string[]; now?: number } = {}): number | null {
  if (!storage || !key) return null;
  try {
    storage.setItem(draftStorageKey(key), JSON.stringify({ v: VERSION, savedAt: now, values: draftValues(values, exclude) }));
    return now;
  } catch {
    return null;
  }
}

/** Removes a draft. */
export function clearDraft(storage: DraftStorage | null, key: string): void {
  try {
    storage?.removeItem(draftStorageKey(key));
  } catch {
    // blocked storage: nothing to remove
  }
}
