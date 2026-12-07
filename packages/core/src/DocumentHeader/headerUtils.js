/*
 * Action handling for DocumentHeader, kept free of React so tests/documentHeader.test.js can run it.
 */

/**
 * Whether an action applies now.
 * action: { statuses?: string[], hidden?: boolean, can?: boolean | (status) => boolean }
 */
export function isAvailable(action, status) {
  if (!action || action.hidden) return false;
  if (Array.isArray(action.statuses) && !action.statuses.includes(status)) return false;
  if (typeof action.can === 'function') return !!action.can(status);
  if (action.can === false) return false;
  return true;
}

/**
 * Which actions show as buttons and which go into the "more" menu.
 * - only available actions count
 * - `max` buttons at most (the rest overflow), primary actions first in line for a button
 * - narrow: one button (the first primary, or the first action), the rest overflow
 * - actions with `overflow: true` always go to the menu
 * Returns { buttons, menu } keeping the original order inside each.
 * @param {any[]} [actions]
 * @param {{ status?: any, max?: number, narrow?: boolean }} [options]
 */
export function splitActions(actions = [], { status, max = 3, narrow = false } = {}) {
  const available = actions.filter((a) => isAvailable(a, status));
  const pinned = available.filter((a) => !a.overflow);
  const limit = narrow ? 1 : max;
  const ranked = [...pinned].sort((a, b) => (b.type === 'primary') - (a.type === 'primary'));
  const chosen = new Set(ranked.slice(0, limit));
  return {
    buttons: available.filter((a) => chosen.has(a)),
    menu: available.filter((a) => !chosen.has(a)),
  };
}
