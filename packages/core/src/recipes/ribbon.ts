/*
 * Ribbon (Badge.Ribbon): the look shared by the React component and <eui-ribbon>.
 * A small label on the top corner of a card ("New", a version, a status) that sticks out past its edge,
 * with a folded corner under it. Fills are a shade darker than Badge's so the small text keeps at least
 * 4.5:1 contrast.
 */
import { cx } from '../cx.ts';
import { textOn } from '../colors.ts';

export type RibbonPlacement = 'start' | 'end';
/** Parts (classNames / styles keys; data-slot="ribbon-<part>"). */
export type RibbonPart = 'root' | 'ribbon' | 'text' | 'corner';

export const RIBBON_PLACEMENTS: readonly RibbonPlacement[] = ['start', 'end'];

/** Fill and text of the theme and preset colors. */
export const RIBBON_COLORS: Record<string, string> = {
  primary: 'bg-primary text-white',
  secondary: 'bg-secondary text-white',
  success: 'bg-success text-white',
  danger: 'bg-danger text-white',
  warning: 'bg-warning text-ink',
  info: 'bg-info text-ink',
  blue: 'bg-blue-600 text-white',
  geekblue: 'bg-indigo-600 text-white',
  cyan: 'bg-cyan-700 text-white',
  green: 'bg-green-700 text-white',
  lime: 'bg-lime-400 text-ink',
  yellow: 'bg-yellow-400 text-ink',
  gold: 'bg-amber-400 text-ink',
  orange: 'bg-orange-700 text-white',
  volcano: 'bg-red-700 text-white',
  red: 'bg-red-600 text-white',
  magenta: 'bg-pink-700 text-white',
  purple: 'bg-purple-600 text-white',
  gray: 'bg-gray-600 text-white',
};

/** A color that is neither a theme nor a preset name: kept only when it looks like a plain CSS color. */
const CSS_COLOR = /^(?:#[\da-f]{3,8}|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\([\d\s.,%/+-]+\)|[a-z]{3,20})$/i;

export const RIBBON_ROOT = 'relative block';

/** The text; long text is cut with an ellipsis (on the text, so the fold outside the ribbon still shows). */
export const RIBBON_TEXT = 'block truncate';

/**
 * Classes and inline styles of the ribbon and its folded corner.
 * color: theme / preset name, or any plain CSS color ('#7c3aed', 'rgb(0 0 0)'); other values give primary.
 */
export function ribbonLook({ color = 'primary', placement = 'end' }: { color?: string; placement?: RibbonPlacement } = {}): {
  ribbon: string;
  corner: string;
  style: Record<string, string> | undefined;
  cornerStyle: Record<string, string> | undefined;
} {
  const name = String(color ?? '').trim();
  const preset = RIBBON_COLORS[name];
  const css = !preset && CSS_COLOR.test(name) ? name : null;
  const fill = preset ?? (css ? '' : RIBBON_COLORS.primary);
  const start = placement === 'start';
  return {
    ribbon: cx(
      'absolute top-2 z-10 max-w-[calc(100%-1rem)] rounded-sm px-2 text-xs leading-[22px] font-medium whitespace-nowrap shadow-sm',
      start ? '-left-2 rounded-bl-none' : '-right-2 rounded-br-none',
      fill
    ),
    // the fold: a small triangle under the part that sticks out, a shade darker than the ribbon
    corner: cx('absolute top-full size-2 brightness-[.65]', start ? 'left-0 [clip-path:polygon(0_0,100%_0,100%_100%)]' : 'right-0 [clip-path:polygon(0_0,100%_0,0_100%)]', fill),
    style: css ? { backgroundColor: css, color: textOn(css) } : undefined,
    cornerStyle: css ? { backgroundColor: css } : undefined,
  };
}
