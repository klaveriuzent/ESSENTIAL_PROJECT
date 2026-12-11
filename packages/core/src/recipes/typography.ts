/*
 * Typography: the look shared by every framework layer. Title (h1-h5), Text (inline), Paragraph
 * (block), Link; a type color, text decorations drawn with their own elements (strong, i, u, del, mark,
 * code, kbd), a copy button, and text cut after one or more lines that can open.
 */
import { cx } from '../cx.ts';

/** Text color by meaning. */
export type TypographyType = 'secondary' | 'success' | 'warning' | 'danger';
/** Heading level of a Title. */
export type TitleLevel = 1 | 2 | 3 | 4 | 5;
/** Parts (classNames / styles keys; data-slot="typography-<part>"). */
export type TypographyPart = 'root' | 'content' | 'copy' | 'expand';

export const TYPOGRAPHY_TYPES: readonly TypographyType[] = ['secondary', 'success', 'warning', 'danger'];

/** Text color per type (each with its dark-mode twin). */
export const TYPOGRAPHY_COLORS: Record<TypographyType, string> = {
  secondary: 'text-ink/65 dark:text-ink-dark/65',
  success: 'text-success-strong dark:text-success-light',
  warning: 'text-amber-700 dark:text-warning',
  danger: 'text-danger-strong dark:text-danger-light',
};

const TITLE_SIZE: Record<TitleLevel, string> = {
  1: 'text-3xl leading-tight',
  2: 'text-2xl leading-tight',
  3: 'text-xl leading-snug',
  4: 'text-lg leading-snug',
  5: 'text-base leading-normal',
};

/** A level from 1 to 5 (other values give 1). */
export const titleLevel = (level: unknown): TitleLevel => {
  const n = Math.trunc(Number(level));
  return (n >= 1 && n <= 5 ? n : 1) as TitleLevel;
};

/** The color part: disabled wins over type. */
export function typographyColor(type?: TypographyType | null, disabled?: boolean): string {
  if (disabled) return 'cursor-not-allowed text-ink/40 select-none dark:text-ink-dark/40';
  return (type && TYPOGRAPHY_COLORS[type]) || '';
}

/** Root classes of a Title. */
export const titleClass = (level: TitleLevel, type?: TypographyType | null, disabled?: boolean): string =>
  cx('mt-0 mb-2 font-semibold break-words text-ink dark:text-ink-dark', TITLE_SIZE[level], typographyColor(type, disabled));

/** Root classes of a Text (inline). */
export const textClass = (type?: TypographyType | null, disabled?: boolean): string => cx('break-words', typographyColor(type, disabled));

/** Root classes of a Paragraph (block). */
export const paragraphClass = (type?: TypographyType | null, disabled?: boolean): string =>
  cx('mt-0 mb-4 leading-relaxed break-words', typographyColor(type, disabled));

/** Root classes of a Link. */
export const linkClass = (disabled?: boolean): string =>
  disabled
    ? 'cursor-not-allowed text-ink/40 dark:text-ink-dark/40'
    : 'text-primary underline-offset-2 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light';

/** The wrapper (Typography): body text that reads well, with room between blocks. */
export const TYPOGRAPHY_ROOT = 'text-ink dark:text-ink-dark';

/** Classes of the decoration elements, by element. */
export const TYPOGRAPHY_DECORATION = {
  strong: 'font-semibold',
  i: 'italic',
  u: 'underline underline-offset-2',
  del: 'line-through',
  mark: 'rounded-sm bg-yellow-200 px-0.5 text-ink dark:bg-yellow-400/30 dark:text-ink-dark',
  code: 'mx-0.5 rounded border border-line bg-page px-1 py-px font-mono text-[0.9em] dark:border-line-dark dark:bg-page-dark',
  kbd: 'mx-0.5 rounded border border-b-2 border-line bg-page px-1 font-mono text-[0.9em] dark:border-line-dark dark:bg-page-dark',
} as const;

/** The elements to wrap the content in, outermost first. */
export function decorationTags(d: {
  code?: boolean;
  keyboard?: boolean;
  mark?: boolean;
  underline?: boolean;
  delete?: boolean;
  strong?: boolean;
  italic?: boolean;
}): (keyof typeof TYPOGRAPHY_DECORATION)[] {
  const tags: (keyof typeof TYPOGRAPHY_DECORATION)[] = [];
  if (d.strong) tags.push('strong');
  if (d.underline) tags.push('u');
  if (d.delete) tags.push('del');
  if (d.code) tags.push('code');
  if (d.keyboard) tags.push('kbd');
  if (d.mark) tags.push('mark');
  if (d.italic) tags.push('i');
  return tags;
}

/** The copy button next to the text. */
export const TYPOGRAPHY_COPY =
  'ms-1 inline-flex size-5 cursor-pointer items-center justify-center rounded align-[-0.2em] text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light [:where(&)_svg]:size-3.5';

/** The "more" / "less" button of an expandable ellipsis. */
export const TYPOGRAPHY_EXPAND =
  'ms-1 cursor-pointer text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary dark:text-primary-light';

export interface EllipsisOptions {
  /** Lines shown before the cut. */
  rows?: number;
  expandable?: boolean | 'collapsible';
}

/** The number of lines to cut at (at least 1). */
export const ellipsisRows = (rows: unknown): number => {
  const n = Math.trunc(Number(rows));
  return n >= 1 ? n : 1;
};

/**
 * Class and style of the element holding cut text: one line ends with "…" on the same line, more lines
 * are clamped. Undefined when the text is not cut (no ellipsis or opened).
 */
export function ellipsisLook(rows: number, inline: boolean): { className: string; style?: Record<string, string | number> } {
  if (rows <= 1) return { className: cx('truncate', inline ? 'inline-block max-w-full align-bottom' : 'block') };
  return { className: 'overflow-hidden', style: { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: rows } };
}

/** The settings of the ellipsis prop (true = one line, not expandable). */
export function normalizeEllipsis<T extends object>(value: boolean | T | undefined | null): (T & EllipsisOptions) | null {
  if (!value) return null;
  if (value === true) return {} as T & EllipsisOptions;
  return value as T & EllipsisOptions;
}

/** The copy settings (true = copy the text itself). */
export function normalizeCopyable<T extends object>(value: boolean | T | undefined | null): T | null {
  if (!value) return null;
  if (value === true) return {} as T;
  return value;
}
