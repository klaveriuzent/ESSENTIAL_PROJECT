/*
 * Card look, shared by every framework layer: cardVariant() resolves the look from variant / bordered,
 * cardRootLook() gives the root classes and inline style, the other functions the classes of the
 * header, body and action bar, CARD_PARTS the classes of the fixed inner parts. The React and Web
 * Components cards both draw from this, so they look the same.
 */
import { SHADOW, cx, unless } from '../cx.js';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

/**
 * A theme color name as its CSS variable, any other CSS color as is.
 * @param {string} c
 * @returns {string}
 */
export const cardColorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);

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
  skeletonLines: ['h-3 w-3/4 rounded bg-black/10 dark:bg-white/10', 'h-3 rounded bg-black/10 dark:bg-white/10', 'h-3 w-5/6 rounded bg-black/10 dark:bg-white/10'],
  /** one action cell: the action inside fills the whole cell, so the hover tint covers it */
  action: 'flex min-h-11 flex-1 items-stretch text-ink/65 dark:text-ink-dark/65 [&>*]:flex [&>*]:h-auto [&>*]:w-full [&>*]:items-center [&>*]:justify-center [&>*]:rounded-none',
};

/**
 * The look of a card: `variant` wins, else the older `bordered` prop, else elevated.
 * @param {'elevated'|'outlined'|'borderless'|'filled'|'accent'} [variant]
 * @param {boolean} [bordered]
 * @returns {'elevated'|'outlined'|'borderless'|'filled'|'accent'}
 */
export function cardVariant(variant, bordered) {
  return variant ?? (bordered === undefined ? 'elevated' : bordered ? 'outlined' : 'borderless');
}

/**
 * Root classes and inline style of a card.
 * @param {object} options
 * @param {'elevated'|'outlined'|'borderless'|'filled'|'accent'} options.variant  resolved with cardVariant()
 * @param {string} [options.color]  accent strip color
 * @param {boolean} [options.hoverable]
 * @param {boolean} [options.maximized]
 * @param {string} [options.rootUser]  the user's classes on the root (a shadow there replaces the default one)
 * @returns {{ className: string, style: Record<string, string> | undefined }}
 */
export function cardRootLook({ variant, color = 'primary', hoverable = false, maximized = false, rootUser }) {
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
const divider = (filled) => (filled ? 'border-black/5 dark:border-white/10' : 'border-line dark:border-line-dark');

/**
 * Header classes.
 * @param {{ open: boolean, filled: boolean, small: boolean }} options
 */
export function cardHeaderClass({ open, filled, small }) {
  return cx('flex flex-wrap items-center justify-between gap-x-2 gap-y-1', open && cx('border-b', divider(filled)), small ? 'min-h-10 px-3 py-1.5' : 'min-h-14 px-4 py-2');
}

/**
 * Title classes.
 * @param {boolean} small
 */
export const cardTitleClass = (small) => cx('min-w-0 truncate font-semibold', small ? 'text-sm' : 'text-base');

/**
 * Classes of the box around the tool buttons.
 * @param {boolean} hasExtra  extra content sits before the tools
 */
export const cardToolsClass = (hasExtra) => cx('flex items-center gap-0.5', hasExtra && 'ml-1');

/**
 * Body classes.
 * @param {{ small: boolean, maximized: boolean }} options
 */
export const cardBodyClass = ({ small, maximized }) => cx(small ? 'p-3' : 'p-4', maximized && 'flex-1');

/**
 * Action bar classes.
 * @param {boolean} filled
 */
export function cardActionsClass(filled) {
  return cx(
    'flex divide-x border-t',
    filled ? 'divide-black/5 border-black/5 dark:divide-white/10 dark:border-white/10' : 'divide-line border-line bg-page/60 dark:divide-line-dark dark:border-line-dark dark:bg-page-dark/60'
  );
}
