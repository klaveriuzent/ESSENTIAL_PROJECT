/*
 * Screen breakpoints, shared by Row/Col, Space and Descriptions in every framework layer.
 * xs < 576 ≤ sm < 768 ≤ md < 992 ≤ lg < 1200 ≤ xl < 1600 ≤ xxl
 */
export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
/** True for every breakpoint the window is at least as wide as. */
export type Screens = Record<Breakpoint, boolean>;
/**
 * A value per breakpoint, or one value for all screens.
 */
export type Responsive<T> = T | Partial<Record<Breakpoint, T>>;

/**
 * Largest first, so the first match wins when picking a responsive value.
 */
export const BREAKPOINTS: Array<[Breakpoint, number]> = [
  ['xxl', 1600],
  ['xl', 1200],
  ['lg', 992],
  ['md', 768],
  ['sm', 576],
  ['xs', 0],
];

export const NO_SCREENS: Screens = { xs: true, sm: false, md: false, lg: false, xl: false, xxl: false };

let snapshot: Screens = NO_SCREENS;
let queries: Record<Breakpoint, MediaQueryList> | null = null;
const listeners = new Set<() => void>();

function read(): Screens {
  const next = Object.fromEntries(BREAKPOINTS.map(([name, min]) => [name, min === 0 || queries![name].matches])) as Screens;
  // keep the same object while nothing changed (useSyncExternalStore needs a stable snapshot)
  if (BREAKPOINTS.some(([name]) => next[name] !== snapshot[name])) snapshot = next;
  return snapshot;
}

function onChange() {
  read();
  listeners.forEach((l) => l());
}

/** Starts or stops watching every query (one handler per query, so each can be removed again). */
let watchers: Array<() => void> = [];
function watch(on: boolean) {
  if (!on || !queries) {
    watchers.forEach((stop) => stop());
    watchers = [];
    return;
  }
  watchers = Object.values(queries).map((mq) => {
    const handler = () => onChange();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  });
}

function setup() {
  if (queries || typeof window === 'undefined') return;
  queries = Object.fromEntries(BREAKPOINTS.map(([name, min]) => [name, window.matchMedia(`(min-width: ${min}px)`)])) as Record<Breakpoint, MediaQueryList>;
  read();
}

/**
 * Calls `listener` whenever the matching breakpoints change; returns the unsubscribe function.
 * The media queries are watched only while someone listens: the last unsubscribe stops watching.
 */
export function subscribeScreens(listener: () => void): () => void {
  setup();
  if (!listeners.size) watch(true);
  listeners.add(listener);
  return () => {
    if (listeners.delete(listener) && !listeners.size) watch(false);
  };
}

/** { xs, sm, md, lg, xl, xxl }: true for every breakpoint the window is at least as wide as. Same object while nothing changed. */
export function getScreens(): Screens {
  setup();
  return queries ? read() : snapshot;
}

/**
 * Value for the current screens: a plain value is returned as is; an object like { xs: 1, md: 3 }
 * gives the value of the largest matching breakpoint (or `fallback`).
 */
export function pickResponsive<T>(value: Responsive<T> | null | undefined, screens: Partial<Screens>, fallback?: T): T | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return (value as T | undefined) ?? fallback;
  const byScreen = value as Partial<Record<Breakpoint, T>>;
  for (const [name] of BREAKPOINTS) {
    if (screens[name] && byScreen[name] !== undefined) return byScreen[name];
  }
  return fallback;
}
