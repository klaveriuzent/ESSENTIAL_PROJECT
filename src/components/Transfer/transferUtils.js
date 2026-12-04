/*
 * List math for Transfer, kept free of React so tests/transfer.test.js can run it.
 */

/** Items split into the source list (in data order) and the target list (in targetKeys order). */
export function splitLists(dataSource = [], targetKeys = []) {
  const byKey = new Map(dataSource.map((d) => [d.key, d]));
  const target = new Set(targetKeys);
  return {
    left: dataSource.filter((d) => !target.has(d.key)),
    right: targetKeys.map((k) => byKey.get(k)).filter(Boolean),
  };
}

/** New target keys after moving `keys` right (appended, in data order) or left (removed). */
export function moveKeys(targetKeys = [], keys = [], direction, dataSource = []) {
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
export function filterItems(items, query, test) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => (test ? test(q, item) : [item.title, item.description].some((v) => String(v ?? '').toLowerCase().includes(q))));
}

/** 'all' | 'some' | 'none': how many of the selectable items in a list are selected. */
export function selectionState(items, selected) {
  const usable = items.filter((i) => !i.disabled);
  const n = usable.filter((i) => selected.includes(i.key)).length;
  if (!usable.length || n === 0) return 'none';
  return n === usable.length ? 'all' : 'some';
}
