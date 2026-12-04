/*
 * List logic for ApprovalInbox, kept free of React so tests/approvalInbox.test.js can run it.
 *
 * An item: { key, number, type?, title?, requester?, amount?, submittedAt?, deadline?, urgent?, delegatedFrom? }
 */

const HOUR = 3600 * 1000;

/**
 * Is an item urgent? Marked urgent, or its deadline is past / within `soonMs` (default 24 hours).
 */
export function isUrgent(item, now = Date.now(), soonMs = 24 * HOUR) {
  if (item.urgent) return true;
  if (!item.deadline) return false;
  const t = new Date(item.deadline).getTime();
  return Number.isFinite(t) && t - now <= soonMs;
}

/** Tab filters: 'all' | 'urgent' | 'delegated'. */
export const TABS = ['all', 'urgent', 'delegated'];

const matches = (item, tab, now) => (tab === 'urgent' ? isUrgent(item, now) : tab === 'delegated' ? !!item.delegatedFrom : true);

/** Number of items per tab: { all, urgent, delegated }. */
export function countTabs(items = [], now = Date.now()) {
  return Object.fromEntries(TABS.map((t) => [t, items.filter((it) => matches(it, t, now)).length]));
}

/**
 * Items of one tab that contain `query` (number, title, requester, type; case-insensitive),
 * soonest deadline first (no deadline last), urgent ones before others with the same deadline.
 */
export function filterInbox(items = [], { tab = 'all', query = '', now = Date.now() } = {}) {
  const q = query.trim().toLowerCase();
  const time = (it) => {
    const t = it.deadline ? new Date(it.deadline).getTime() : NaN;
    return Number.isFinite(t) ? t : Infinity;
  };
  return items
    .filter((it) => matches(it, tab, now))
    .filter((it) => !q || [it.number, it.title, it.requester, it.type].some((v) => String(v ?? '').toLowerCase().includes(q)))
    .sort((a, b) => time(a) - time(b) || isUrgent(b, now) - isUrgent(a, now));
}

/**
 * State of the "select all" box over the visible items: 'none' | 'some' | 'all'.
 */
export function selectionState(selected, visibleKeys) {
  const set = new Set(selected);
  const n = visibleKeys.filter((k) => set.has(k)).length;
  return n === 0 ? 'none' : n === visibleKeys.length ? 'all' : 'some';
}

/** Select-all toggle: selects every visible key, or clears them when all are selected. */
export function toggleAll(selected, visibleKeys) {
  const set = new Set(selected);
  if (selectionState(selected, visibleKeys) === 'all') visibleKeys.forEach((k) => set.delete(k));
  else visibleKeys.forEach((k) => set.add(k));
  return [...set];
}
