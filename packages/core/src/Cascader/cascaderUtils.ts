/*
 * Path helpers for Cascader, free of React so tests/cascader.test.js can run them.
 */
import { textOf } from '../Select/textOf.ts';

/** The fields of a Cascader option read here; other fields pass through untouched. */
export interface CascaderOption {
  value?: unknown;
  label?: unknown;
  children?: this[];
  isLeaf?: boolean;
  disabled?: boolean;
}

/** The options along a value path ([company, plant] -> [companyOption, plantOption]); stops at the first miss. */
export function findPath<O extends CascaderOption>(options: O[] = [], values: readonly unknown[] | null = []): O[] {
  const out: O[] = [];
  let level: O[] | undefined = options;
  for (const v of values ?? []) {
    const hit = level?.find((o) => o.value === v);
    if (!hit) break;
    out.push(hit);
    level = hit.children as O[] | undefined;
  }
  return out;
}

/** The option lists shown as columns for an expanded path: the root, then each expanded option's children. */
export function columnsOf<O extends CascaderOption>(options: O[] = [], activePath: readonly unknown[] = []): O[][] {
  const cols: O[][] = [options];
  for (const o of findPath(options, activePath)) {
    if (o.children?.length) cols.push(o.children as O[]);
    else break;
  }
  return cols;
}

/** True when an option still has a level below it (children, or isLeaf: false for lazy loading). */
export const hasChildren = (o: CascaderOption | null | undefined): boolean => !!o && ((o.children?.length ?? 0) > 0 || o.isLeaf === false);

/**
 * Every pickable path: the leaves, or every node with changeOnSelect.
 * Returns arrays of options; a path is disabled when any option on it is.
 */
export function flattenPaths<O extends CascaderOption>(options: O[] = [], { changeOnSelect = false }: { changeOnSelect?: boolean } = {}): O[][] {
  const out: O[][] = [];
  const walk = (list: O[] | undefined, trail: O[]) => {
    for (const o of list ?? []) {
      const path = [...trail, o];
      const kids = (o.children?.length ?? 0) > 0;
      if (!kids || changeOnSelect) out.push(path);
      if (kids) walk(o.children as O[], path);
    }
  };
  walk(options, []);
  return out;
}

/** Plain text of a path's labels joined with the separator ("PT A / Plant Medan"). */
export const pathText = (path: readonly CascaderOption[], separator = ' / '): string => path.map((o) => textOf(o.label ?? o.value)).join(separator);

/**
 * Paths whose joined labels contain the query (ignoring case), at most `limit`.
 * Results: [{ path, text, disabled }].
 */
export function searchPaths<O extends CascaderOption>(
  options: O[],
  query: string,
  {
    changeOnSelect = false,
    limit = 50,
    separator = ' / ',
    filter,
  }: { changeOnSelect?: boolean; limit?: number; separator?: string; filter?: (query: string, path: O[]) => boolean } = {},
): { path: O[]; text: string; disabled: boolean }[] {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return [];
  const out: { path: O[]; text: string; disabled: boolean }[] = [];
  for (const path of flattenPaths(options, { changeOnSelect })) {
    const text = pathText(path, separator);
    const hit = filter ? filter(query, path) : text.toLowerCase().includes(q);
    if (!hit) continue;
    out.push({ path, text, disabled: path.some((o) => !!o.disabled) });
    if (out.length >= limit) break;
  }
  return out;
}
