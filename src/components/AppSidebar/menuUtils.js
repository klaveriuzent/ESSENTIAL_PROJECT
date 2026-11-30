/**
 * Menu items have this shape:
 *   { key, label, icon?, children?, disabled?, extra?, href? }  -> menu item (children = submenu)
 *   { type: 'group', label, children }                         -> titled group
 *   { type: 'divider' }                                        -> separator line
 *     icon  : element, e.g. icon: <Gauge />
 *     extra : content on the right, e.g. extra: <Badge count={3} />
 */

/** true if `key` is in `items` (including submenus and groups). */
export function containsKey(items = [], key) {
  return items.some((it) => (it.type !== 'group' && it.key === key) || containsKey(it.children, key));
}

/** Keys of the submenus that contain `key`, outermost first (groups are skipped). */
export function findParentKeys(items = [], key, parents = []) {
  for (const it of items) {
    if (it.type !== 'group' && it.key === key) return parents;
    if (it.children) {
      const found = findParentKeys(it.children, key, it.type === 'group' ? parents : [...parents, it.key]);
      if (found) return found;
    }
  }
  return null;
}

/** Find a menu item by key. */
export function findItem(items = [], key) {
  for (const it of items) {
    if (it.type !== 'group' && it.key === key) return it;
    const found = findItem(it.children, key);
    if (found) return found;
  }
  return null;
}
