/*
 * Path helpers for Cascader, free of React so tests/cascader.test.js can run them.
 */
import { textOf } from '../Select/textOf.js';

/** The options along a value path ([company, plant] -> [companyOption, plantOption]); stops at the first miss. */
export function findPath(options = [], values = []) {
  const out = [];
  let level = options;
  for (const v of values ?? []) {
    const hit = level?.find((o) => o.value === v);
    if (!hit) break;
    out.push(hit);
    level = hit.children;
  }
  return out;
}

/** The option lists shown as columns for an expanded path: the root, then each expanded option's children. */
export function columnsOf(options = [], activePath = []) {
  const cols = [options];
  for (const o of findPath(options, activePath)) {
    if (o.children?.length) cols.push(o.children);
    else break;
  }
  return cols;
}

/** True when an option still has a level below it (children, or isLeaf: false for lazy loading). */
export const hasChildren = (o) => !!o && (o.children?.length > 0 || o.isLeaf === false);

/**
 * Every pickable path: the leaves, or every node with changeOnSelect.
 * Returns arrays of options; a path is disabled when any option on it is.
 */
export function flattenPaths(options = [], { changeOnSelect = false } = {}) {
  const out = [];
  const walk = (list, trail) => {
    for (const o of list ?? []) {
      const path = [...trail, o];
      const kids = o.children?.length > 0;
      if (!kids || changeOnSelect) out.push(path);
      if (kids) walk(o.children, path);
    }
  };
  walk(options, []);
  return out;
}

/** Plain text of a path's labels joined with the separator ("PT A / Plant Medan"). */
export const pathText = (path, separator = ' / ') => path.map((o) => textOf(o.label ?? o.value)).join(separator);

/**
 * Paths whose joined labels contain the query (ignoring case), at most `limit`.
 * Results: [{ path, text, disabled }].
 * @param {any[]} options
 * @param {string} query
 * @param {{ changeOnSelect?: boolean, limit?: number, separator?: string, filter?: (query: string, path: any[]) => boolean }} [config]
 */
export function searchPaths(options, query, { changeOnSelect = false, limit = 50, separator = ' / ', filter } = {}) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return [];
  const out = [];
  for (const path of flattenPaths(options, { changeOnSelect })) {
    const text = pathText(path, separator);
    const hit = filter ? filter(query, path) : text.toLowerCase().includes(q);
    if (!hit) continue;
    out.push({ path, text, disabled: path.some((o) => o.disabled) });
    if (out.length >= limit) break;
  }
  return out;
}
