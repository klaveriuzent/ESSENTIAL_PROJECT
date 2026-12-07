/*
 * One-hue blue ramps (the same blue as series slot 1) as Tailwind classes, light and dark steps.
 * Written out in full so Tailwind finds every class.
 *
 * Sequential (magnitude: heatmaps): light mode runs light -> dark; dark mode flips the anchor, so
 * "near zero" always recedes toward the surface.
 * Ordinal (order: funnel stages): first stage darkest on light, lightest on dark; the step nearest
 * the surface still clears 2:1 contrast against it.
 */

// steps 100, 200, 300, 400, 500, 600, 700
export const SEQUENTIAL_FILL = [
  'fill-[#cce3fd] dark:fill-[#0e3d7e]',
  'fill-[#9dc8f7] dark:fill-[#1757ac]',
  'fill-[#6aabf1] dark:fill-[#2370cd]',
  'fill-[#338ced] dark:fill-[#338ced]',
  'fill-[#2370cd] dark:fill-[#6aabf1]',
  'fill-[#1757ac] dark:fill-[#9dc8f7]',
  'fill-[#0e3d7e] dark:fill-[#cce3fd]',
];
export const SEQUENTIAL_BG = [
  'bg-[#cce3fd] dark:bg-[#0e3d7e]',
  'bg-[#9dc8f7] dark:bg-[#1757ac]',
  'bg-[#6aabf1] dark:bg-[#2370cd]',
  'bg-[#338ced] dark:bg-[#338ced]',
  'bg-[#2370cd] dark:bg-[#6aabf1]',
  'bg-[#1757ac] dark:bg-[#9dc8f7]',
  'bg-[#0e3d7e] dark:bg-[#cce3fd]',
];
/** Cell with no value at all (not the same as 0). */
export const EMPTY_FILL = 'fill-ink/[0.06] dark:fill-ink-dark/[0.08]';
export const EMPTY_BG = 'bg-ink/[0.06] dark:bg-ink-dark/[0.08]';

// light: 700 -> 250, dark: 250 -> 600
export const ORDINAL_FILL = [
  'fill-[#0e3d7e] dark:fill-[#84b9f3]',
  'fill-[#1757ac] dark:fill-[#6aabf1]',
  'fill-[#2370cd] dark:fill-[#519ced]',
  'fill-[#257de0] dark:fill-[#338ced]',
  'fill-[#338ced] dark:fill-[#257de0]',
  'fill-[#6aabf1] dark:fill-[#2370cd]',
  'fill-[#84b9f3] dark:fill-[#1757ac]',
];
export const ORDINAL_BG = [
  'bg-[#0e3d7e] dark:bg-[#84b9f3]',
  'bg-[#1757ac] dark:bg-[#6aabf1]',
  'bg-[#2370cd] dark:bg-[#519ced]',
  'bg-[#257de0] dark:bg-[#338ced]',
  'bg-[#338ced] dark:bg-[#257de0]',
  'bg-[#6aabf1] dark:bg-[#2370cd]',
  'bg-[#84b9f3] dark:bg-[#1757ac]',
];

/** Status colors for gauge bands: name -> CSS color (theme tokens), any other string is used as is. */
export const STATUS_COLORS: Record<string, string> = {
  success: 'var(--color-success)',
  good: 'var(--color-success)',
  warning: 'var(--color-warning)',
  danger: 'var(--color-danger)',
  critical: 'var(--color-danger)',
  info: 'var(--color-info)',
  primary: 'var(--color-primary)',
};
export const statusColor = (c: string): string => STATUS_COLORS[c] ?? c;
