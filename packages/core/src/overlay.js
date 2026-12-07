/*
 * Overlay plumbing shared by every framework layer: body scroll lock, the Esc layer stack and focus
 * handling for open overlays. Plain DOM, no framework. The stack is module state, so overlays from
 * different framework layers on one page still close top-first.
 */
import { trapTab } from './focus.js';

// Open layers (overlays and popups), newest last: only the top one reacts to Esc.
const layers = [];
let locks = 0;
let saved = null; // body styles before the first lock

/**
 * @typedef {object} Layer
 * @property {() => boolean} isTop True while this layer is the newest one.
 * @property {() => void} close Removes the layer from the stack.
 */

/**
 * Adds a layer on top of the stack. Returns { isTop(), close() }.
 * @returns {Layer}
 */
export function openLayer() {
  const token = {};
  layers.push(token);
  return {
    isTop: () => layers.at(-1) === token,
    close() {
      const i = layers.indexOf(token);
      if (i >= 0) layers.splice(i, 1);
    },
  };
}

/**
 * Body scroll lock, counted so nested overlays unlock only when the last one closes. The scrollbar's
 * width is added as padding, so the page does not shift sideways when the scrollbar disappears.
 * @returns {void}
 */
export function lockScroll() {
  if (locks++ > 0) return;
  const body = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  if (scrollbar > 0) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + scrollbar}px`;
  body.style.overflow = 'hidden';
}

/**
 * Undoes one lockScroll(); the page scrolls again after the last one.
 * @returns {void}
 */
export function unlockScroll() {
  if (--locks > 0 || !saved) return;
  document.body.style.overflow = saved.overflow;
  document.body.style.paddingRight = saved.paddingRight;
  saved = null;
}

/**
 * True when `target` is inside a portaled popup opened after `panel`, e.g. the list of a Select
 * placed in a Popover. Popups are appended to <body> in opening order, so "later in the document"
 * means "opened from inside". A press there is not an outside click for `panel`.
 * @param {EventTarget | null} target
 * @param {Element | null | undefined} panel
 * @returns {boolean}
 */
export function inNestedPopup(target, panel) {
  const popup = target instanceof Element ? target.closest('[data-popup]') : null;
  if (!popup || !panel || popup === panel || panel.contains(popup)) return false;
  return !!(panel.compareDocumentPosition(popup) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * Esc handling for a popup (select list, dropdown, popover, ...). It shares the layer stack with
 * modal overlays, so Esc in a popup inside a dialog closes only the popup. onEscape is optional:
 * a popup that handles Esc itself still registers, so the layers below ignore the key.
 * Returns the function that removes the layer again.
 * @param {(e: KeyboardEvent) => void} [onEscape]
 * @returns {() => void}
 */
export function escapeLayer(onEscape) {
  const layer = openLayer();
  // Every listener for the same key event still sees this layer on top: closing happens later,
  // and the layer is only removed by the returned function.
  const onKey = (e) => e.key === 'Escape' && layer.isTop() && onEscape?.(e);
  document.addEventListener('keydown', onKey);
  return () => {
    document.removeEventListener('keydown', onKey);
    layer.close();
  };
}

/**
 * Body scroll lock + Esc + focus management for an open overlay (dialog, drawer, sheet).
 * getPanel returns the panel element (read when needed, so it may be set later). trapFocus keeps
 * Tab inside the panel; lockScroll = false leaves the page scrollable. Focus goes to the panel and
 * back to the element focused before when the returned function runs.
 * @param {() => HTMLElement | null | undefined} getPanel
 * @param {object} [options]
 * @param {(e: KeyboardEvent) => void} [options.onEscape] Called on Esc while this overlay is on top.
 * @param {boolean} [options.keyboard] Esc closes (default true).
 * @param {boolean} [options.trapFocus] Keeps Tab inside the panel (default true).
 * @param {boolean} [options.lockScroll] Locks the page scroll (default true).
 * @returns {() => void} Closes the overlay handling again.
 */
export function openOverlay(getPanel, { onEscape, keyboard = true, trapFocus = true, lockScroll: lock = true } = {}) {
  if (lock) lockScroll();
  const layer = openLayer();
  const previouslyFocused = document.activeElement;
  getPanel()?.focus({ preventScroll: true });

  const onKey = (e) => {
    if (!layer.isTop()) return;
    if (e.key === 'Escape' && keyboard) {
      e.stopPropagation();
      onEscape?.(e);
    } else if (trapFocus) {
      trapTab(e, getPanel());
    }
  };
  document.addEventListener('keydown', onKey);

  return () => {
    document.removeEventListener('keydown', onKey);
    layer.close();
    if (lock) unlockScroll();
    if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
  };
}
