/*
 * Card look, shared by every framework layer: cardVariant() resolves the look from variant / bordered,
 * cardRootLook() gives the root classes and inline style, the other functions the classes of the
 * header, body and action bar, CARD_PARTS the classes of the fixed inner parts. The React and Web
 * Components cards both draw from this, so they look the same.
 */
import { SHADOW, cx, unless } from '../cx.ts';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

/** The look of a card. */
export type CardVariant = 'elevated' | 'outlined' | 'borderless' | 'filled' | 'accent';

/** Options of cardRootLook(). */
export interface CardRootLookOptions {
  /** resolved with cardVariant() */
  variant: CardVariant;
  /** accent strip color */
  color?: string;
  hoverable?: boolean;
  maximized?: boolean;
  /** the user's classes on the root (a shadow there replaces the default one) */
  rootUser?: string | null;
}

/**
 * A theme color name as its CSS variable, any other CSS color as is.
 */
export const cardColorVar = (c: string): string => (THEME.includes(c) ? `var(--color-${c})` : c);

/** Classes of the fixed inner parts. */
export const CARD_PARTS = {
  extra: 'ml-auto flex shrink-0 flex-wrap items-center gap-1',
  /** a tool button in the header (collapse, maximize, reload, close) */
  toolButton:
    'flex size-7 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4',
  /** the reload icon while reloading */
  reloading: 'animate-spin [animation-direction:reverse]',
  /** the backdrop behind a maximized card */
  backdrop: 'fixed inset-0 z-[999] bg-black/45',
  /** the loading placeholder and its three lines */
  skeleton: 'animate-pulse space-y-3',
  skeletonLines: ['h-3 w-3/4 rounded bg-skeleton dark:bg-skeleton-dark', 'h-3 rounded bg-skeleton dark:bg-skeleton-dark', 'h-3 w-5/6 rounded bg-skeleton dark:bg-skeleton-dark'],
  /** one action cell: the action inside fills the whole cell, so the hover tint covers it */
  action: 'flex min-h-11 flex-1 items-stretch text-ink/65 dark:text-ink-dark/65 [&>*]:flex [&>*]:h-auto [&>*]:w-full [&>*]:items-center [&>*]:justify-center [&>*]:rounded-none',
};

/**
 * The look of a card: `variant` wins, else the older `bordered` prop, else elevated.
 */
export function cardVariant(variant?: CardVariant, bordered?: boolean): CardVariant {
  return variant ?? (bordered === undefined ? 'elevated' : bordered ? 'outlined' : 'borderless');
}

/**
 * Root classes and inline style of a card.
 */
export function cardRootLook({ variant, color = 'primary', hoverable = false, maximized = false, rootUser }: CardRootLookOptions): {
  className: string;
  style: Record<string, string> | undefined;
} {
  const filled = variant === 'filled';
  const className = cx(
    maximized ? 'fixed inset-4 z-[1000] flex flex-col overflow-auto sm:inset-8' : 'overflow-hidden',
    filled ? 'bg-page dark:bg-white/5' : 'bg-surface dark:bg-surface-dark',
    'rounded-md',
    (variant === 'outlined' || variant === 'accent') && 'border border-line dark:border-line-dark',
    variant === 'accent' && 'border-l-4',
    variant === 'borderless' && unless(rootUser, 'shadow-sm', SHADOW),
    variant === 'elevated' && unless(rootUser, 'shadow-md shadow-black/5 ring-1 ring-black/5 dark:ring-white/10', SHADOW),
    hoverable && (variant === 'elevated' ? 'transition-shadow hover:shadow-lg' : 'transition-shadow hover:shadow-md')
  );
  return { className, style: variant === 'accent' ? { borderLeftColor: cardColorVar(color) } : undefined };
}

/** Header / action bar dividers: a hairline that suits the card's background. */
const divider = (filled: boolean) => (filled ? 'border-black/5 dark:border-white/10' : 'border-line dark:border-line-dark');

/**
 * Header classes.
 */
export function cardHeaderClass({ open, filled, small }: { open: boolean; filled: boolean; small: boolean }): string {
  return cx('flex flex-wrap items-center justify-between gap-x-2 gap-y-1', open && cx('border-b', divider(filled)), small ? 'min-h-10 px-3 py-1.5' : 'min-h-14 px-4 py-2');
}

/**
 * Title classes.
 */
export const cardTitleClass = (small: boolean): string => cx('min-w-0 truncate font-semibold', small ? 'text-sm' : 'text-base');

/**
 * Classes of the box around the tool buttons.
 * @param hasExtra  extra content sits before the tools
 */
export const cardToolsClass = (hasExtra: boolean): string => cx('flex items-center gap-0.5', hasExtra && 'ml-1');

/**
 * Body classes.
 */
export const cardBodyClass = ({ small, maximized }: { small: boolean; maximized: boolean }): string => cx(small ? 'p-3' : 'p-4', maximized && 'flex-1');

/**
 * Action bar classes.
 */
export function cardActionsClass(filled: boolean): string {
  return cx(
    'flex divide-x border-t',
    filled ? 'divide-black/5 border-black/5 dark:divide-white/10 dark:border-white/10' : 'divide-line border-line bg-page/60 dark:divide-line-dark dark:border-line-dark dark:bg-page-dark/60'
  );
}
