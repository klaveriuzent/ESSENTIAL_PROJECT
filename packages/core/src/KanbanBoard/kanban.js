/*
 * Pure helpers of KanbanBoard: items are one flat array; each item names its column in `field` (and,
 * with swimlanes, its lane in `laneField`). The order of the array is the order of the cards inside
 * every column / lane cell.
 */

/**
 * A CSS url() of a URL that cannot end early: quotes, backslashes, parentheses and line breaks are
 * percent-encoded, so the value cannot close the url() and add another one (or another property).
 * @param {unknown} url
 * @returns {string}
 */
export const cssUrl = (url) => `url("${String(url).replace(/["'\\()\t\n\f\r ]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)}")`;

/**
 * CSS background of a card cover: an image URL (http(s), a path, or data:) as a safe url(), or a color.
 * A color that holds url(), image(), a backslash, ';' or braces is refused (undefined), so a cover cannot
 * load another image or add properties.
 * @param {unknown} cover
 * @param {(color: string) => string} [mapColor] e.g. theme names to CSS variables.
 * @returns {string | undefined}
 */
export function coverBackground(cover, mapColor = (c) => c) {
  if (cover === null || cover === undefined || cover === '') return undefined;
  const s = String(cover);
  if (/^(https?:|\/|data:)/.test(s)) return `center / cover ${cssUrl(s)}`;
  if (/[\\;{}<>]|url\s*\(|image(-set)?\s*\(|element\s*\(/i.test(s)) return undefined;
  return mapColor(s);
}

const inCell = (it, column, field, laneField, lane) => it[field] === column && (!laneField || it[laneField] === lane);

/**
 * Items of one column (and lane, when laneField is given), in board order.
 * @type {<T>(items: T[], column: any, field?: string, options?: { laneField?: string, lane?: any }) => T[]}
 */
export const itemsOf = (items, column, field = 'column', { laneField, lane } = {}) => items.filter((it) => inCell(it, column, field, laneField, lane));

/**
 * Moves the item with `key` to `toColumn` (and `toLane`) at position `toIndex` among that cell's other
 * items. Returns a new array (the input is not changed); unknown keys return the same array.
 * @param {any[]} items
 * @param {any} key
 * @param {any} toColumn
 * @param {number} toIndex
 * @param {{ rowKey?: string, field?: string, laneField?: string, toLane?: any }} [options]
 */
export function moveItem(items, key, toColumn, toIndex, { rowKey = 'key', field = 'column', laneField, toLane } = {}) {
  const from = items.findIndex((it) => it[rowKey] === key);
  if (from < 0) return items;
  const lane = laneField ? (toLane !== undefined ? toLane : items[from][laneField]) : undefined;
  const moved = { ...items[from], [field]: toColumn, ...(laneField ? { [laneField]: lane } : {}) };
  const rest = items.filter((_, i) => i !== from);
  const targets = rest.filter((it) => inCell(it, toColumn, field, laneField, lane));
  const index = Math.max(0, Math.min(toIndex, targets.length));
  // insert before the cell's item now at `index`, or after its last item
  let at;
  if (index < targets.length) at = rest.indexOf(targets[index]);
  else if (targets.length) at = rest.indexOf(targets.at(-1)) + 1;
  else at = rest.length;
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/**
 * Where an item sits: { column, lane, index } (index within its cell), or null.
 * @param {any[]} items
 * @param {any} key
 * @param {{ rowKey?: string, field?: string, laneField?: string }} [options]
 */
export function positionOf(items, key, { rowKey = 'key', field = 'column', laneField } = {}) {
  const item = items.find((it) => it[rowKey] === key);
  if (!item) return null;
  const lane = laneField ? item[laneField] : undefined;
  const index = itemsOf(items, item[field], field, { laneField, lane }).indexOf(item);
  return laneField ? { column: item[field], lane, index } : { column: item[field], index };
}

/**
 * What a key press on a focused card does (arrow keys are handled apart):
 * - not held: Enter opens the card when the board has onItemClick ('open'), else picks it up;
 *   Space always picks it up ('pick')
 * - held: Space / Enter drop it ('drop'), Escape puts it back ('cancel')
 * Returns null for other keys.
 */
export function cardKeyAction(key, { held = false, clickable = false } = {}) {
  if (held) {
    if (key === ' ' || key === 'Enter') return 'drop';
    if (key === 'Escape') return 'cancel';
    return null;
  }
  if (key === 'Enter') return clickable ? 'open' : 'pick';
  if (key === ' ') return 'pick';
  return null;
}

/** Share of a work-in-progress limit used, 0..n (1 = full), and its tone. */
export function wipLevel(count, limit) {
  if (!limit) return null;
  const ratio = count / limit;
  return { ratio, tone: ratio > 1 ? 'over' : ratio >= 0.8 ? 'near' : 'ok' };
}
