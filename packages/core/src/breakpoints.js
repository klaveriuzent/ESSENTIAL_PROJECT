/*
 * Screen breakpoints, shared by Row/Col, Space and Descriptions in every framework layer.
 * xs < 576 ≤ sm < 768 ≤ md < 992 ≤ lg < 1200 ≤ xl < 1600 ≤ xxl
 */
/** @typedef {'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl'} Breakpoint */
/** @typedef {Record<Breakpoint, boolean>} Screens True for every breakpoint the window is at least as wide as. */
/**
 * A value per breakpoint, or one value for all screens.
 * @template T
 * @typedef {T | Partial<Record<Breakpoint, T>>} Responsive
 */

/**
 * Largest first, so the first match wins when picking a responsive value.
 * @type {Array<[Breakpoint, number]>}
 */
export const BREAKPOINTS = [
  ['xxl', 1600],
  ['xl', 1200],
  ['lg', 992],
  ['md', 768],
  ['sm', 576],
  ['xs', 0],
];

/** @type {Screens} */
export const NO_SCREENS = { xs: true, sm: false, md: false, lg: false, xl: false, xxl: false };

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

/**
 * Calls `listener` whenever the matching breakpoints change; returns the unsubscribe function.
 * @param {() => void} listener
 * @returns {() => void}
 */
export function subscribeScreens(listener) {
  setup();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** { xs, sm, md, lg, xl, xxl }: true for every breakpoint the window is at least as wide as. Same object while nothing changed.
 * @returns {Screens}
 */
export function getScreens() {
  setup();
  return queries ? read() : snapshot;
}

/**
 * Value for the current screens: a plain value is returned as is; an object like { xs: 1, md: 3 }
 * gives the value of the largest matching breakpoint (or `fallback`).
 * @template T
 * @param {Responsive<T> | null | undefined} value
 * @param {Partial<Screens>} screens
 * @param {T} [fallback]
 * @returns {T | undefined}
 */
export function pickResponsive(value, screens, fallback) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value ?? fallback;
  for (const [name] of BREAKPOINTS) {
    if (screens[name] && value[name] !== undefined) return value[name];
  }
  return fallback;
}
