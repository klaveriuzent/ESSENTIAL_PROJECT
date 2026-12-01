/*
 * Screen breakpoints, shared by Row/Col, Space and Descriptions.
 * xs < 576 ≤ sm < 768 ≤ md < 992 ≤ lg < 1200 ≤ xl < 1600 ≤ xxl
 */
import { useSyncExternalStore } from 'react';

/** Largest first, so the first match wins when picking a responsive value. */
export const BREAKPOINTS = [
  ['xxl', 1600],
  ['xl', 1200],
  ['lg', 992],
  ['md', 768],
  ['sm', 576],
  ['xs', 0],
];

const NO_SCREENS = { xs: true, sm: false, md: false, lg: false, xl: false, xxl: false };

let snapshot = NO_SCREENS;
let queries = null;
const listeners = new Set();

function read() {
  const next = Object.fromEntries(BREAKPOINTS.map(([name, min]) => [name, min === 0 || queries[name].matches]));
  // keep the same object while nothing changed (useSyncExternalStore needs a stable snapshot)
  if (BREAKPOINTS.some(([name]) => next[name] !== snapshot[name])) snapshot = next;
  return snapshot;
}

function setup() {
  if (queries || typeof window === 'undefined') return;
  queries = Object.fromEntries(BREAKPOINTS.map(([name, min]) => [name, window.matchMedia(`(min-width: ${min}px)`)]));
  const onChange = () => {
    read();
    listeners.forEach((l) => l());
  };
  Object.values(queries).forEach((mq) => mq.addEventListener('change', onChange));
  read();
}

function subscribe(listener) {
  setup();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSnapshot = () => {
  setup();
  return queries ? read() : snapshot;
};

/** { xs, sm, md, lg, xl, xxl }: true for every breakpoint the window is at least as wide as (Grid.useBreakpoint). */
export function useBreakpoint() {
  return useSyncExternalStore(subscribe, getSnapshot, () => NO_SCREENS);
}

/**
 * Value for the current screens: a plain value is returned as is; an object like { xs: 1, md: 3 }
 * gives the value of the largest matching breakpoint (or `fallback`).
 */
export function pickResponsive(value, screens, fallback) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value ?? fallback;
  for (const [name] of BREAKPOINTS) {
    if (screens[name] && value[name] !== undefined) return value[name];
  }
  return fallback;
}
