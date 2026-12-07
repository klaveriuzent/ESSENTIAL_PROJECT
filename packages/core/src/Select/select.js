/*
 * Select logic shared by every framework layer: flattening option groups, filtering while typing,
 * the column grid of a lookup list and where the popup goes.
 */
import { getValue } from '../Table/tableUtils.js';
import { textOf } from './textOf.js';

/**
 * @typedef {{ label?: any, value?: any, disabled?: boolean, options?: SelectOption[], [key: string]: any }} SelectOption
 * @typedef {{ title?: any, dataIndex?: string | string[], width?: number, align?: 'left' | 'center' | 'right', key?: string | number, render?: (value: any, option: any, index: number) => any }} SelectColumn
 */

/**
 * Groups ({ label, options }) flattened; the options keep their own objects, groupOf maps an option
 * to its group's title.
 * @param {SelectOption[]} options
 * @returns {{ flat: SelectOption[], groupOf: Map<SelectOption, any> }}
 */
export function flattenOptions(options) {
  const groupOf = new Map();
  const flat = [];
  for (const o of options ?? []) {
    if (o && Array.isArray(o.options)) {
      for (const c of o.options) {
        flat.push(c);
        groupOf.set(c, o.label);
      }
    } else flat.push(o);
  }
  return { flat, groupOf };
}

/**
 * Typing matches the label's text.
 * @param {string} input
 * @param {SelectOption} option
 */
export const defaultFilter = (input, option) => textOf(option.label).toLowerCase().includes(input.toLowerCase());

/**
 * With columns, typing searches the label and every column's value (e.g. code, name, unit).
 * @param {SelectColumn[]} columns
 * @returns {(input: string, option: SelectOption) => boolean}
 */
export const columnFilter = (columns) => (input, option) => {
  const q = input.toLowerCase();
  return [option.label, ...columns.map((c) => getValue(option, c.dataIndex))].some((v) => textOf(v ?? '').toLowerCase().includes(q));
};

/**
 * The content of one cell in an option row.
 * @param {SelectOption} option
 * @param {SelectColumn} col
 * @param {number} i
 */
export const cellValue = (option, col, i) => (col.render ? col.render(getValue(option, col.dataIndex), option, i) : getValue(option, col.dataIndex));

/**
 * grid-template-columns of a lookup list: fixed widths stay, the others share the rest; the last
 * track holds the check mark.
 * @param {SelectColumn[]} columns
 */
export const gridColumns = (columns) => [...columns.map((c) => (c.width ? `${c.width}px` : 'minmax(6rem, 1fr)')), '1rem'].join(' ');

/**
 * Wanted popup width: popupWidth, else for a lookup list the columns' widths (undefined: the field's).
 * @param {SelectColumn[] | undefined} columns
 * @param {number | undefined} popupWidth
 * @returns {number | undefined}
 */
export const wantedPopupWidth = (columns, popupWidth) =>
  popupWidth ?? (Array.isArray(columns) && columns.length > 0 ? columns.reduce((sum, c) => sum + (c.width ?? 160), 0) + 56 : undefined);

/**
 * @typedef {object} SelectPopupPosition
 * @property {number} left
 * @property {number} width
 * @property {number} [top]     below the field
 * @property {number} [bottom]  above the field (distance from the window's bottom)
 * @property {number} maxHeight
 */

/**
 * Where the list goes (position: fixed): below the field, or above it when there is more room there;
 * never taller than the room on that side, so the last option can always be reached. A wider lookup
 * list starts at the field's left edge but stays inside the window.
 * @param {{ top: number, bottom: number, left: number, width: number }} rect  the field's bounding rect
 * @param {{ listHeight?: number, wantedWidth?: number, viewportWidth?: number, viewportHeight?: number }} [options]
 * @returns {SelectPopupPosition}
 */
export function selectPopupPosition(rect, { listHeight = 256, wantedWidth, viewportWidth = window.innerWidth, viewportHeight = window.innerHeight } = {}) {
  const below = viewportHeight - rect.bottom;
  const up = below < Math.min(listHeight, 200) + 8 && rect.top > below;
  const room = (up ? rect.top : below) - 12;
  const width = Math.min(Math.max(rect.width, wantedWidth ?? 0), viewportWidth - 16);
  return {
    left: Math.max(8, Math.min(rect.left, viewportWidth - width - 8)),
    width,
    top: up ? undefined : rect.bottom + 4,
    bottom: up ? viewportHeight - rect.top + 4 : undefined,
    maxHeight: Math.max(80, Math.min(listHeight, room)),
  };
}
