/*
 * Select logic shared by every framework layer: flattening option groups, filtering while typing,
 * the column grid of a lookup list and where the popup goes.
 */
import { getValue } from '../Table/tableUtils.ts';
import { textOf } from './textOf.ts';

/** An option, or a group of options ({ label, options }). */
export interface SelectOption {
  label?: unknown;
  value?: unknown;
  disabled?: boolean;
  options?: SelectOption[];
  [key: string]: unknown;
}

/** A column of a lookup list. */
export interface SelectColumn {
  title?: unknown;
  dataIndex?: string | string[];
  width?: number;
  align?: 'left' | 'center' | 'right';
  key?: string | number | bigint;
  /** Content of the cell (method syntax: a column typed with the app's own option still fits) */
  render?(value: unknown, option: SelectOption, index: number): unknown;
}

/** A group of options: its title and the options. */
export interface SelectOptionGroupOf<O> {
  label?: unknown;
  options: O[];
}

const isGroup = <O extends SelectOption>(o: O | SelectOptionGroupOf<O>): o is SelectOptionGroupOf<O> => !!o && Array.isArray(o.options);

/**
 * Groups ({ label, options }) flattened; the options keep their own objects, groupOf maps an option
 * to its group's title.
 */
export function flattenOptions<O extends SelectOption>(options: readonly (O | SelectOptionGroupOf<O>)[] | null | undefined): { flat: O[]; groupOf: Map<O, unknown> } {
  const groupOf = new Map<O, unknown>();
  const flat: O[] = [];
  for (const o of options ?? []) {
    if (isGroup(o)) {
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
 */
export const defaultFilter = (input: string, option: SelectOption): boolean => textOf(option.label).toLowerCase().includes(input.toLowerCase());

/**
 * With columns, typing searches the label and every column's value (e.g. code, name, unit).
 */
export const columnFilter = (columns: SelectColumn[]) => (input: string, option: SelectOption): boolean => {
  const q = input.toLowerCase();
  return [option.label, ...columns.map((c) => getValue(option, c.dataIndex))].some((v) => textOf(v ?? '').toLowerCase().includes(q));
};

/**
 * The content of one cell in an option row.
 */
export const cellValue = (option: SelectOption, col: SelectColumn, i: number): unknown => (col.render ? col.render(getValue(option, col.dataIndex), option, i) : getValue(option, col.dataIndex));

/**
 * grid-template-columns of a lookup list: fixed widths stay, the others share the rest; the last
 * track holds the check mark.
 */
export const gridColumns = (columns: SelectColumn[]): string => [...columns.map((c) => (c.width ? `${c.width}px` : 'minmax(6rem, 1fr)')), '1rem'].join(' ');

/**
 * Wanted popup width: popupWidth, else for a lookup list the columns' widths (undefined: the field's).
 */
export const wantedPopupWidth = (columns: SelectColumn[] | undefined, popupWidth: number | undefined): number | undefined =>
  popupWidth ?? (Array.isArray(columns) && columns.length > 0 ? columns.reduce((sum, c) => sum + (c.width ?? 160), 0) + 56 : undefined);

/** Where the Select popup goes (position: fixed). */
export interface SelectPopupPosition {
  left: number;
  width: number;
  /** below the field */
  top?: number;
  /** above the field (distance from the window's bottom) */
  bottom?: number;
  maxHeight: number;
}

/**
 * Where the list goes (position: fixed): below the field, or above it when there is more room there;
 * never taller than the room on that side, so the last option can always be reached. A wider lookup
 * list starts at the field's left edge but stays inside the window.
 * @param rect  the field's bounding rect
 */
export function selectPopupPosition(
  rect: { top: number; bottom: number; left: number; width: number },
  {
    listHeight = 256,
    wantedWidth,
    viewportWidth = window.innerWidth,
    viewportHeight = window.innerHeight,
  }: { listHeight?: number; wantedWidth?: number; viewportWidth?: number; viewportHeight?: number } = {},
): SelectPopupPosition {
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
