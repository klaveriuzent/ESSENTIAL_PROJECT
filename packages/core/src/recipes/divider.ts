/*
 * Divider: the look shared by every framework layer. A line between sections (horizontal, optionally
 * with a title in it) or between inline items (vertical, e.g. links in a toolbar).
 */
import { cx } from '../cx.ts';

export type DividerType = 'horizontal' | 'vertical';
/** Where the title sits on a horizontal line. */
export type DividerTitlePlacement = 'start' | 'center' | 'end';
/** Line style. */
export type DividerVariant = 'solid' | 'dashed' | 'dotted';
/** Space above and below a horizontal line. */
export type DividerSize = 'small' | 'middle' | 'large';
/** Parts (classNames / styles keys; data-slot="divider-<part>"). Both lines beside a title are `rail`. */
export type DividerPart = 'root' | 'rail' | 'content';

export const DIVIDER_TYPES: readonly DividerType[] = ['horizontal', 'vertical'];
export const DIVIDER_VARIANTS: readonly DividerVariant[] = ['solid', 'dashed', 'dotted'];

const LINE = 'border-line dark:border-line-dark';
const STYLE: Record<DividerVariant, string> = { solid: '', dashed: 'border-dashed', dotted: 'border-dotted' };
const SPACE: Record<DividerSize, string> = { small: 'my-2', middle: 'my-4', large: 'my-6' };

/**
 * Old and new names of the title position: left / right are start / end (they follow the page
 * direction, so they flip in right-to-left pages). Anything else is center.
 */
export function dividerPlacement(value: unknown): DividerTitlePlacement {
  if (value === 'left' || value === 'start') return 'start';
  if (value === 'right' || value === 'end') return 'end';
  return 'center';
}

/** The margin between the title and the edge, as a CSS length (a number is pixels); undefined when not set. */
export function dividerMargin(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return `${Math.max(0, value)}px`;
  if (typeof value === 'string' && /^\d+(\.\d+)?(px|rem|em|%)?$/.test(value.trim())) {
    const v = value.trim();
    return /\d$/.test(v) ? `${v}px` : v;
  }
  return undefined;
}

export interface DividerLookOptions {
  type?: DividerType;
  /** A title is shown (horizontal only). */
  hasTitle?: boolean;
  titlePlacement?: DividerTitlePlacement;
  variant?: DividerVariant;
  /** Plain title: normal weight and the body text size, instead of a heading-like title. */
  plain?: boolean;
  size?: DividerSize;
  /** Distance between the title and the edge it sits at (start / end placement), as a CSS length. */
  margin?: string;
}

export interface DividerLook {
  root: string;
  /** The line before the title. */
  railStart: string;
  /** The line after the title. */
  railEnd: string;
  content: string;
  railStartStyle?: Record<string, string>;
  railEndStyle?: Record<string, string>;
}

/** Classes (and styles for a fixed title margin) of a Divider. */
export function dividerLook({
  type = 'horizontal',
  hasTitle = false,
  titlePlacement = 'center',
  variant = 'solid',
  plain = false,
  size = 'large',
  margin,
}: DividerLookOptions = {}): DividerLook {
  const line = STYLE[variant] ?? '';
  if (type === 'vertical') {
    return {
      root: cx('relative -top-[0.06em] mx-2 inline-block h-[0.9em] border-s align-middle', LINE, line),
      railStart: '',
      railEnd: '',
      content: '',
    };
  }
  if (!hasTitle) {
    return { root: cx('clear-both block w-full min-w-full border-t', SPACE[size] ?? SPACE.large, LINE, line), railStart: '', railEnd: '', content: '' };
  }
  const rail = cx('border-t', LINE, line);
  // the rail on the title's side is short (5%, or the given margin); the other one takes the rest
  const short = 'w-[5%] shrink-0';
  const startShort = titlePlacement === 'start';
  const endShort = titlePlacement === 'end';
  const fixed = margin !== undefined;
  return {
    root: cx(
      'clear-both flex w-full min-w-full items-center whitespace-nowrap text-ink dark:text-ink-dark',
      size === 'small' ? 'my-2' : 'my-4',
      plain ? 'text-sm font-normal' : 'text-base font-medium'
    ),
    railStart: cx(rail, startShort ? (fixed ? 'shrink-0' : short) : 'grow basis-0'),
    railEnd: cx(rail, endShort ? (fixed ? 'shrink-0' : short) : 'grow basis-0'),
    content: cx(
      'min-w-0 whitespace-normal',
      startShort && margin === '0px' ? 'pe-4' : endShort && margin === '0px' ? 'ps-4' : 'px-4'
    ),
    railStartStyle: startShort && fixed ? { width: margin } : undefined,
    railEndStyle: endShort && fixed ? { width: margin } : undefined,
  };
}
