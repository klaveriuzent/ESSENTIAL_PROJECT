/*
 * Badge look, shared by every framework layer: badgeHidden() / badgeCountText() decide what shows,
 * badgeIndicatorLook() gives the classes and inline style (only for a custom CSS color) of the count
 * or dot, BADGE_PARTS the classes of the root and the corner holder. The React and Web Components
 * badges both draw from this, so they look the same.
 */
import { cx } from '../cx.js';
import { NAMED_SOLID_COLORS, SOLID_COLORS, textOn } from '../colors.js';

/** Classes of the root (standing alone or wrapping content) and of the corner holder. */
export const BADGE_PARTS = {
  root: 'inline-flex',
  rootWrapping: 'relative isolate inline-flex',
  indicator: 'absolute top-0 right-0 z-10 translate-x-1/2 -translate-y-1/2',
};

/**
 * True when nothing shows: no count (or 0 without showZero); a dot hides only for count 0.
 * @param {{ count?: any, dot?: boolean, showZero?: boolean }} options
 */
export function badgeHidden({ count, dot = false, showZero = false }) {
  const empty = count === undefined || count === null || count === '' || (count === 0 && !showZero);
  return dot ? count === 0 && !showZero : empty;
}

/**
 * The count as shown: numbers above overflowCount become "99+".
 * @param {any} count
 * @param {number} [overflowCount]
 */
export function badgeCountText(count, overflowCount = 99) {
  return typeof count === 'number' && count > overflowCount ? `${overflowCount}+` : count;
}

/**
 * Classes and inline style of the count or dot.
 * @param {{ color?: string, dot?: boolean, wraps?: boolean }} [options]  color: theme / preset name or any CSS color
 * @returns {{ className: string, style: Record<string, string> | undefined }}
 */
export function badgeIndicatorLook({ color = 'danger', dot = false, wraps = false } = {}) {
  const colors = SOLID_COLORS[color] ?? NAMED_SOLID_COLORS[color];
  // any other value is a CSS color, e.g. '#52c41a'
  const style = colors ? undefined : { background: color, color: textOn(color) };
  const className = dot
    ? cx('block size-2 rounded-full', colors, wraps && 'ring-2 ring-surface dark:ring-surface-dark')
    : cx(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold whitespace-nowrap',
        colors,
        wraps && 'ring-2 ring-surface dark:ring-surface-dark'
      );
  return { className, style };
}
