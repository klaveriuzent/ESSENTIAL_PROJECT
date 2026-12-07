/*
 * Keyboard focus helpers shared by overlays, menus and popups.
 */

/** The parts of a keyboard event these helpers read; a DOM KeyboardEvent or a framework's wrapper fits. */
export type KeyEventLike = Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>;

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]',
  '[contenteditable="true"]',
].join(',');

/** Elements inside `root` that Tab can reach, in DOM order (skips tabindex -1, inert and hidden parts).
 */
export function getFocusable(root: ParentNode | null | undefined): HTMLElement[] {
  if (!root) return [];
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && !el.closest('[inert]') && !el.closest('[hidden]') && el.getClientRects().length > 0
  );
}

/**
 * Keeps Tab / Shift+Tab inside `root` (for modal dialogs). Returns true when it moved the focus.
 */
export function trapTab(e: KeyEventLike, root: HTMLElement | null | undefined): boolean {
  if (e.key !== 'Tab' || !root) return false;
  const items = getFocusable(root);
  if (items.length === 0) {
    e.preventDefault();
    root.focus({ preventScroll: true });
    return true;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  // Popups (Select list, DatePicker panel, Dropdown, ...) are portaled outside the dialog but belong to it.
  if (active?.closest?.('[data-popup]')) return false;
  const outside = !root.contains(active);
  if (e.shiftKey && (active === first || active === root || outside)) {
    e.preventDefault();
    last.focus();
    return true;
  }
  if (!e.shiftKey && (active === last || outside)) {
    e.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

/**
 * Arrow Up / Down (or Left / Right when horizontal), Home and End over a list of items, wrapping around.
 * Returns true when the key was handled (the caller should then preventDefault).
 */
export function moveFocus(e: Pick<KeyboardEvent, 'key'>, items: HTMLElement[], { horizontal = false }: { horizontal?: boolean } = {}): boolean {
  if (items.length === 0) return false;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
  const prevKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
  let target: HTMLElement;
  if (e.key === nextKey) target = items[(i + 1) % items.length];
  else if (e.key === prevKey) target = items[(i - 1 + items.length) % items.length];
  else if (e.key === 'Home') target = items[0];
  else if (e.key === 'End') target = items[items.length - 1];
  else return false;
  target.focus();
  return true;
}
