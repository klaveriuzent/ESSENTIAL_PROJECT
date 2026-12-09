/*
 * List math for Transfer, kept free of React so tests/core/transfer.test.js can run it.
 */

/** Key of a Transfer item. */
export type TransferKey = string | number;

/** The fields of a Transfer item read here; other fields pass through untouched. */
export interface TransferItem {
  key: TransferKey;
  title?: unknown;
  description?: unknown;
  disabled?: boolean;
}

/** Items split into the source list (in data order) and the target list (in targetKeys order). */
export function splitLists<T extends TransferItem>(dataSource: T[] = [], targetKeys: TransferKey[] = []): { left: T[]; right: T[] } {
  const byKey = new Map(dataSource.map((d) => [d.key, d]));
  const target = new Set(targetKeys);
  return {
    left: dataSource.filter((d) => !target.has(d.key)),
    right: targetKeys.map((k) => byKey.get(k)).filter((d): d is T => Boolean(d)),
  };
}

/** New target keys after moving `keys` right (appended, in data order) or left (removed). */
export function moveKeys(
  targetKeys: TransferKey[] = [],
  keys: TransferKey[] = [],
  direction?: 'left' | 'right',
  dataSource: TransferItem[] = [],
): TransferKey[] {
  if (direction === 'left') {
    const out = new Set(keys);
    return targetKeys.filter((k) => !out.has(k));
  }
  const have = new Set(targetKeys);
  const wanted = new Set(keys);
  const added = dataSource.filter((d) => wanted.has(d.key) && !have.has(d.key)).map((d) => d.key);
  // keys not in dataSource are still moved, after the known ones
  const extra = keys.filter((k) => !have.has(k) && !added.includes(k));
  return [...targetKeys, ...added, ...extra];
}

/** Items a search query matches: title or description, ignoring case, or a custom test. */
export function filterItems<T extends TransferItem>(items: T[], query: unknown, test?: ((query: string, item: T) => boolean) | null): T[] {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => (test ? test(q, item) : [item.title, item.description].some((v) => String(v ?? '').toLowerCase().includes(q))));
}

/** 'all' | 'some' | 'none': how many of the selectable items in a list are selected. */
export function selectionState(items: TransferItem[], selected: TransferKey[]): 'all' | 'some' | 'none' {
  const usable = items.filter((i) => !i.disabled);
  const n = usable.filter((i) => selected.includes(i.key)).length;
  if (!usable.length || n === 0) return 'none';
  return n === usable.length ? 'all' : 'some';
}
