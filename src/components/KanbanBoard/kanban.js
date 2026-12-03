/*
 * Pure helpers of KanbanBoard: items are one flat array; each item names its column in `field`.
 * The order of the array is the order of the cards inside every column.
 */

/** Items of one column, in board order. */
export const itemsOf = (items, column, field = 'column') => items.filter((it) => it[field] === column);

/**
 * Moves the item with `key` to `toColumn` at position `toIndex` among that column's other items.
 * Returns a new array (the input is not changed); unknown keys return the same array.
 */
export function moveItem(items, key, toColumn, toIndex, { rowKey = 'key', field = 'column' } = {}) {
  const from = items.findIndex((it) => it[rowKey] === key);
  if (from < 0) return items;
  const moved = { ...items[from], [field]: toColumn };
  const rest = items.filter((_, i) => i !== from);
  const targets = rest.filter((it) => it[field] === toColumn);
  const index = Math.max(0, Math.min(toIndex, targets.length));
  // insert before the target column's item now at `index`, or after its last item
  let at;
  if (index < targets.length) at = rest.indexOf(targets[index]);
  else if (targets.length) at = rest.indexOf(targets.at(-1)) + 1;
  else at = rest.length;
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/** Where an item sits: { column, index } (index within its column), or null. */
export function positionOf(items, key, { rowKey = 'key', field = 'column' } = {}) {
  const item = items.find((it) => it[rowKey] === key);
  if (!item) return null;
  return { column: item[field], index: itemsOf(items, item[field], field).indexOf(item) };
}
