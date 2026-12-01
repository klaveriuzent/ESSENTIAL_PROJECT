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

// Open overlays, newest last: Esc and the scroll lock only concern the top one.
const stack = [];
let savedOverflow = '';

/**
 * Body scroll lock + Escape handling + focus management for an open overlay.
 * trapFocus keeps Tab inside the panel (modal dialogs); the topmost overlay wins when they stack.
 */
export function useOverlay(open, { onEscape, keyboard = true, panelRef, trapFocus = true }) {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => {
    if (!open) return;
    const token = {};
    if (stack.length === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    stack.push(token);

    // focus the panel so keyboard users land inside it (it is in the DOM by now)
    const previouslyFocused = document.activeElement;
    panelRef?.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (stack.at(-1) !== token) return;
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
      stack.splice(stack.indexOf(token), 1);
      if (stack.length === 0) document.body.style.overflow = savedOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
    };
  }, [open, keyboard, panelRef, trapFocus]);
}
