/*
 * Badge look, shared by every framework layer: badgeHidden() / badgeCountText() decide what shows,
 * badgeIndicatorLook() gives the classes and inline style (only for a custom CSS color) of the count
 * or dot, BADGE_PARTS the classes of the root and the corner holder. The React and Web Components
 * badges both draw from this, so they look the same.
 */
import { cx } from '../cx.ts';
import { NAMED_SOLID_COLORS, SOLID_COLORS, textOn } from '../colors.ts';

// the color tables looked up by any name (an unknown one gives undefined)
const SOLID_BY_NAME: Partial<Record<string, string>> = SOLID_COLORS;
const NAMED_BY_NAME: Partial<Record<string, string>> = NAMED_SOLID_COLORS;

/** Classes of the root (standing alone or wrapping content) and of the corner holder. */
export const BADGE_PARTS = {
  root: 'inline-flex',
  rootWrapping: 'relative isolate inline-flex',
  indicator: 'absolute top-0 right-0 z-10 translate-x-1/2 -translate-y-1/2',
  /**
   * The number inside the count. Its text box is trimmed to the digits (cap height to baseline), so the
   * pill centers the digits themselves and not the font's empty space above and below them, which
   * differs per font and per platform; digits of equal width keep every count aligned the same way.
   * Browsers without text-box trimming keep the plain centering.
   */
  value: 'block tabular-nums [text-box:trim-both_cap_alphabetic]',
};

/**
 * True when nothing shows: no count (or 0 without showZero); a dot hides only for count 0.
 */
export function badgeHidden({ count, dot = false, showZero = false }: { count?: unknown; dot?: boolean; showZero?: boolean }): boolean {
  const empty = count === undefined || count === null || count === '' || (count === 0 && !showZero);
  return dot ? count === 0 && !showZero : empty;
}

/**
 * The count as shown: numbers above overflowCount become "99+".
 */
export function badgeCountText<T>(count: T, overflowCount = 99): T | string {
  return typeof count === 'number' && count > overflowCount ? `${overflowCount}+` : count;
}

/**
 * Classes and inline style of the count or dot.
 * color: theme / preset name or any CSS color
 */
export function badgeIndicatorLook({ color = 'danger', dot = false, wraps = false }: { color?: string; dot?: boolean; wraps?: boolean } = {}): {
  className: string;
  style: Record<string, string> | undefined;
} {
  const colors = SOLID_BY_NAME[color] ?? NAMED_BY_NAME[color];
  // any other value is a CSS color, e.g. '#52c41a'
  const style = colors ? undefined : { background: color, color: textOn(color) };
  const className = dot
    ? cx('block size-2 rounded-full', colors, wraps && 'ring-2 ring-surface dark:ring-surface-dark')
    : cx(
        // size from the --badge-size / --badge-font-size theme tokens (see theme.css)
        'inline-flex h-(--badge-size) min-w-(--badge-size) items-center justify-center rounded-full px-1.5 text-(length:--badge-font-size) leading-none font-semibold whitespace-nowrap',
        colors,
        wraps && 'ring-2 ring-surface dark:ring-surface-dark'
      );
  return { className, style };
}
