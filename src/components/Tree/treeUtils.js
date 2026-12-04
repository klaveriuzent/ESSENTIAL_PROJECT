/*
 * Tree math for Tree and TreeSelect, kept free of React so tests/tree.test.js can run it.
 * A node: { key, title, children?, disabled?, disableCheckbox?, selectable?, checkable?, isLeaf?, icon? }.
 */

/**
 * Lookup tables for a tree: key -> { node, parent, children (keys), depth, path (ancestor keys) },
 * plus every key in reading order.
 */
export function indexTree(treeData = []) {
  const byKey = new Map();
  const order = [];
  const walk = (nodes, parent, depth, path) => {
    for (const node of nodes ?? []) {
      const kids = node.children ?? [];
      byKey.set(node.key, { node, parent, depth, path, children: kids.map((c) => c.key) });
      order.push(node.key);
      walk(kids, node.key, depth + 1, [...path, node.key]);
    }
  };
  walk(treeData, null, 0, []);
  return { byKey, order };
}

/** Every key that has children (for "expand all"). */
export const parentKeys = (index) => index.order.filter((k) => index.byKey.get(k).children.length > 0);

/** A node takes part in check cascading unless it (or its checkbox) is disabled. */
const checkable = (entry) => !entry.node.disabled && !entry.node.disableCheckbox && entry.node.checkable !== false;

/**
 * Full check state from a list of checked keys, with cascading: a checked node checks its
 * descendants, and a parent is checked when all its checkable children are, half-checked when some are.
 * Returns { checked: Set, half: Set }.
 */
export function conductCheck(index, keys) {
  const checked = new Set();
  const down = (key) => {
    const e = index.byKey.get(key);
    if (!e) return;
    if (checkable(e)) checked.add(key);
    e.children.forEach(down);
  };
  for (const k of keys ?? []) down(k);
  const half = new Set();
  // children before parents: walk the reading order backwards
  for (let i = index.order.length - 1; i >= 0; i--) {
    const key = index.order[i];
    const e = index.byKey.get(key);
    const kids = e.children.map((c) => index.byKey.get(c)).filter(checkable);
    if (!kids.length || !checkable(e)) continue;
    const all = kids.every((c) => checked.has(c.node.key));
    const some = kids.some((c) => checked.has(c.node.key) || half.has(c.node.key));
    if (all) checked.add(key);
    else {
      checked.delete(key);
      if (some) half.add(key);
    }
  }
  return { checked, half };
}

/**
 * Checks or unchecks `key` (with its subtree when cascading). Returns the new { checked, half }.
 * strict: no cascading, the key alone toggles.
 */
export function toggleCheck(index, checkedKeys, key, on, strict = false) {
  if (strict) {
    const next = new Set(checkedKeys);
    if (on) next.add(key);
    else next.delete(key);
    return { checked: next, half: new Set() };
  }
  const { checked } = conductCheck(index, checkedKeys);
  const set = (k) => {
    const e = index.byKey.get(k);
    if (!e) return;
    if (checkable(e)) {
      if (on) checked.add(k);
      else checked.delete(k);
    }
    e.children.forEach(set);
  };
  set(key);
  // an unchecked node also unchecks its ancestors before they are recomputed
  if (!on) for (const p of index.byKey.get(key)?.path ?? []) checked.delete(p);
  return conductCheck(index, [...checked]);
}

/**
 * The fewest keys that describe a check state: a fully checked parent stands for its subtree
 * ('parent'), or only the checked leaves ('child'), or every checked key ('all').
 */
export function summarizeChecked(index, checked, strategy = 'all') {
  const list = index.order.filter((k) => checked.has(k));
  if (strategy === 'child') return list.filter((k) => index.byKey.get(k).children.length === 0);
  if (strategy === 'parent') return list.filter((k) => !index.byKey.get(k).path.some((p) => checked.has(p)));
  return list;
}

/**
 * Keys of the nodes a search matches, the ancestors that lead to them (to expand), and every key
 * to keep on screen (matches, their ancestors and their descendants).
 */
export function searchTree(index, test) {
  const matched = new Set();
  const ancestors = new Set();
  for (const key of index.order) {
    const e = index.byKey.get(key);
    if (test(e.node)) {
      matched.add(key);
      e.path.forEach((p) => ancestors.add(p));
    }
  }
  const visible = new Set(ancestors);
  for (const key of index.order) {
    const e = index.byKey.get(key);
    if (matched.has(key) || e.path.some((p) => matched.has(p))) visible.add(key);
  }
  return { matched, ancestors, visible };
}

/** Plain text of a title (string, number, or nested elements), for searching. */
export function textOfTitle(t) {
  if (t == null || typeof t === 'boolean') return '';
  if (typeof t === 'string' || typeof t === 'number') return String(t);
  if (Array.isArray(t)) return t.map(textOfTitle).join('');
  if (typeof t === 'object' && t.props) return textOfTitle(t.props.children);
  return '';
}

/**
 * The rows on screen, in order: nodes whose ancestors are all expanded (and that pass `visible`).
 * Each row: { key, node, depth, hasChildren, expanded, posinset, setsize, lines } where lines[d]
 * tells whether the ancestor at depth d still has siblings below it (to draw guide lines).
 */
export function visibleRows(treeData, expanded, visible) {
  const rows = [];
  const walk = (nodes, depth, lines) => {
    const shown = (nodes ?? []).filter((n) => !visible || visible.has(n.key));
    shown.forEach((node, i) => {
      const kids = node.children ?? [];
      const hasChildren = kids.length > 0 || node.isLeaf === false;
      const open = hasChildren && expanded.has(node.key);
      const last = i === shown.length - 1;
      rows.push({ key: node.key, node, depth, hasChildren, expanded: open, posinset: i + 1, setsize: shown.length, lines, last });
      if (open) walk(kids, depth + 1, [...lines, !last]);
    });
  };
  walk(treeData, 0, []);
  return rows;
}
