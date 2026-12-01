import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { trapTab } from './focus.js';

/**
 * Keeps an overlay mounted while it animates out.
 * Returns { mounted, visible }: render while `mounted`, use the "shown" classes while `visible`.
 *
 * The enter animation needs no timers: shown classes are paired with Tailwind's `starting:` variant
 * (CSS @starting-style), so the browser animates from the hidden look by itself.
 */
export function usePresence(open, duration = 200) {
  const [closing, setClosing] = useState(false);
  const wasOpen = useRef(open);

  useLayoutEffect(() => {
    if (open) {
      setClosing(false);
    } else if (wasOpen.current) {
      setClosing(true);
      const t = setTimeout(() => setClosing(false), duration);
      wasOpen.current = open;
      return () => clearTimeout(t);
    }
    wasOpen.current = open;
  }, [open, duration]);

  return { mounted: open || closing, visible: open };
}

// Open layers (overlays and popups), newest last: only the top one reacts to Esc.
const layers = [];
const isTop = (token) => layers.at(-1) === token;
let locks = 0;
let saved = null; // body styles before the first lock

/**
 * Body scroll lock, counted so nested overlays unlock only when the last one closes. The scrollbar's
 * width is added as padding, so the page does not shift sideways when the scrollbar disappears.
 */
export function lockScroll() {
  if (locks++ > 0) return;
  const body = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  saved = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
  if (scrollbar > 0) body.style.paddingRight = `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + scrollbar}px`;
  body.style.overflow = 'hidden';
}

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
 */
export function inNestedPopup(target, panel) {
  const popup = target instanceof Element ? target.closest('[data-popup]') : null;
  if (!popup || !panel || popup === panel || panel.contains(popup)) return false;
  return !!(panel.compareDocumentPosition(popup) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * Esc handling for popups (Select list, Dropdown, Popover, ...). They share the layer stack with
 * Modal / Drawer, so Esc in a popup inside a Modal closes only the popup. onEscape is optional:
 * popups that handle Esc in their own onKeyDown still register, so the layers below ignore it.
 */
export function useEscapeLayer(active, onEscape) {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const token = {};
    layers.push(token);
    // Every listener for the same key event still sees this layer on top: closing re-renders
    // later, and the layer is only removed in the cleanup.
    const onKey = (e) => e.key === 'Escape' && isTop(token) && escapeRef.current?.(e);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      layers.splice(layers.indexOf(token), 1);
    };
  }, [active]);
}

/**
 * Body scroll lock + Escape handling + focus management for an open overlay.
 * trapFocus keeps Tab inside the panel (modal dialogs); the topmost overlay wins when they stack.
 * lockScroll = false leaves the page scrollable (e.g. a Drawer without a mask).
 */
export function useOverlay(open, { onEscape, keyboard = true, panelRef, trapFocus = true, lockScroll: lock = true }) {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => {
    if (!open) return;
    const token = {};
    if (lock) lockScroll();
    layers.push(token);

    // focus the panel so keyboard users land inside it (it is in the DOM by now)
    const previouslyFocused = document.activeElement;
    panelRef?.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (!isTop(token)) return;
      if (e.key === 'Escape' && keyboard) {
        e.stopPropagation();
        escapeRef.current?.(e);
      } else if (trapFocus) {
        trapTab(e, panelRef?.current);
      }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      layers.splice(layers.indexOf(token), 1);
      if (lock) unlockScroll();
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
    };
  }, [open, keyboard, panelRef, trapFocus, lock]);
}
