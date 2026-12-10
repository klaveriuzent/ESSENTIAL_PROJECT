/*
 * Anchor: the look shared by the React component and <eui-anchor>.
 * Vertical: a thin rail on the left, the active link marked on it. Horizontal: a row of links with a
 * line under the active one, scrolling sideways when it does not fit.
 */
import { cx } from '../cx.ts';

export type AnchorDirection = 'vertical' | 'horizontal';
/** Parts (classNames / styles keys; data-slot="anchor-<part>"). */
export type AnchorPart = 'root' | 'list' | 'item' | 'link';

export const ANCHOR_DIRECTIONS: readonly AnchorDirection[] = ['vertical', 'horizontal'];

/** The nav; sticky while scrolling when affixed. */
export const anchorRootClass = ({ affix }: { affix: boolean }): string => cx('text-sm', affix && 'sticky z-10 self-start');

/** A list of links; the top vertical list draws the rail, nested lists sit on it. */
export const anchorListClass = ({ direction, nested }: { direction: AnchorDirection; nested: boolean }): string =>
  direction === 'horizontal'
    ? 'm-0 flex list-none gap-1 overflow-x-auto border-b border-line p-0 dark:border-line-dark'
    : cx('m-0 flex list-none flex-col p-0', !nested && 'border-l border-line dark:border-line-dark');

export const ANCHOR_ITEM = 'min-w-0';

/** A link; the active one is colored and marked on the rail (vertical) or underlined (horizontal). */
export const anchorLinkClass = ({ direction, active }: { direction: AnchorDirection; active: boolean }): string =>
  cx(
    'block truncate transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
    direction === 'horizontal' ? '-mb-px border-b-2 px-3 py-2 whitespace-nowrap' : '-ml-px border-l-2 py-1 pr-2',
    active
      ? 'border-primary font-medium text-primary-strong dark:border-primary-light dark:text-primary-light'
      : 'border-transparent text-ink/70 hover:text-ink dark:text-ink-dark/70 dark:hover:text-ink-dark'
  );

/** Left padding of a vertical link by depth (px). */
export const anchorIndent = (depth: number): string => `${12 + Math.min(depth, 6) * 12}px`;
