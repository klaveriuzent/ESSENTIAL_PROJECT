/*
 * List logic for ApprovalInbox, kept free of React so tests/core/purchasing.test.js can run it.
 *
 * An item: { key, number, type?, title?, requester?, amount?, submittedAt?, deadline?, urgent?, delegatedFrom? }
 */

/** The fields of an inbox item read here; other fields pass through untouched. */
export interface InboxItem {
  key?: string | number;
  number?: unknown;
  type?: unknown;
  title?: unknown;
  requester?: unknown;
  deadline?: Date | number | string | null;
  urgent?: boolean;
  delegatedFrom?: unknown;
}

/** A tab of the inbox. */
export type InboxTab = 'all' | 'urgent' | 'delegated';

const HOUR = 3600 * 1000;

/**
 * Is an item urgent? Marked urgent, or its deadline is past / within `soonMs` (default 24 hours).
 */
export function isUrgent(item: InboxItem, now: number = Date.now(), soonMs: number = 24 * HOUR): boolean {
  if (item.urgent) return true;
  if (!item.deadline) return false;
  const t = new Date(item.deadline).getTime();
  return Number.isFinite(t) && t - now <= soonMs;
}

/** Tab filters: 'all' | 'urgent' | 'delegated'. */
export const TABS: InboxTab[] = ['all', 'urgent', 'delegated'];

const matches = (item: InboxItem, tab: string, now: number): boolean => (tab === 'urgent' ? isUrgent(item, now) : tab === 'delegated' ? !!item.delegatedFrom : true);

/** Number of items per tab: { all, urgent, delegated }. */
export function countTabs(items: InboxItem[] = [], now: number = Date.now()): Record<InboxTab, number> {
  return Object.fromEntries(TABS.map((t) => [t, items.filter((it) => matches(it, t, now)).length])) as Record<InboxTab, number>;
}

/**
 * Items of one tab that contain `query` (number, title, requester, type; case-insensitive),
 * soonest deadline first (no deadline last), urgent ones before others with the same deadline.
 */
export function filterInbox<T extends InboxItem>(
  items: T[] = [],
  { tab = 'all', query = '', now = Date.now() }: { tab?: InboxTab | (string & {}); query?: string; now?: number } = {},
): T[] {
  const q = query.trim().toLowerCase();
  const time = (it: InboxItem): number => {
    const t = it.deadline ? new Date(it.deadline).getTime() : NaN;
    return Number.isFinite(t) ? t : Infinity;
  };
  return items
    .filter((it) => matches(it, tab, now))
    .filter((it) => !q || [it.number, it.title, it.requester, it.type].some((v) => String(v ?? '').toLowerCase().includes(q)))
    .sort((a, b) => time(a) - time(b) || Number(isUrgent(b, now)) - Number(isUrgent(a, now)));
}

/**
 * State of the "select all" box over the visible items: 'none' | 'some' | 'all'.
 */
export function selectionState<K>(selected: Iterable<K>, visibleKeys: K[]): 'none' | 'some' | 'all' {
  const set = new Set(selected);
  const n = visibleKeys.filter((k) => set.has(k)).length;
  return n === 0 ? 'none' : n === visibleKeys.length ? 'all' : 'some';
}

/** Select-all toggle: selects every visible key, or clears them when all are selected. */
export function toggleAll<K>(selected: Iterable<K>, visibleKeys: K[]): K[] {
  const set = new Set(selected);
  if (selectionState(selected, visibleKeys) === 'all') visibleKeys.forEach((k) => set.delete(k));
  else visibleKeys.forEach((k) => set.add(k));
  return [...set];
}
