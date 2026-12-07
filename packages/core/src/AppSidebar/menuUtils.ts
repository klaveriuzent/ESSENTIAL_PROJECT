/**
 * Menu items have this shape:
 *   { key, label, icon?, children?, disabled?, extra?, href? }  -> menu item (children = submenu)
 *   { type: 'group', label, children }                         -> titled group
 *   { type: 'divider' }                                        -> separator line
 *     icon  : element, e.g. icon: <Gauge />
 *     extra : content on the right, e.g. extra: <Badge count={3} />
 */

/** A menu item, titled group or divider (see above). */
export interface MenuItem {
  key?: string;
  type?: 'group' | 'divider';
  label?: unknown;
  icon?: unknown;
  children?: MenuItem[];
  disabled?: boolean;
  extra?: unknown;
  href?: string;
}

/**
 * true if `key` is in `items` (including submenus and groups).
 */
export function containsKey(items: MenuItem[] | undefined = [], key: string): boolean {
  return items.some((it) => (it.type !== 'group' && it.key === key) || containsKey(it.children, key));
}

/**
 * Keys of the submenus that contain `key`, outermost first (groups are skipped).
 * @returns null when `key` is not in the menu.
 */
export function findParentKeys(items: MenuItem[] | undefined = [], key: string, parents: string[] = []): string[] | null {
  for (const it of items) {
    if (it.type !== 'group' && it.key === key) return parents;
    if (it.children) {
      const found = findParentKeys(it.children, key, it.type === 'group' ? parents : [...parents, it.key as string]);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Find a menu item by key.
 */
export function findItem<T extends MenuItem>(items: T[] | undefined = [], key: string): T | null {
  for (const it of items) {
    if (it.type !== 'group' && it.key === key) return it;
    const found = findItem(it.children as T[] | undefined, key);
    if (found) return found;
  }
  return null;
}
