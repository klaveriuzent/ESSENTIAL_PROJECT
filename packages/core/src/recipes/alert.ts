/*
 * Alert look, shared by every framework layer: alertSetup() resolves the defaults (type, variant,
 * showIcon from banner), the alert*Look() functions give each part's classes (and the accent stripe
 * as inline style), ALERT_PARTS the fixed classes. The React and Web Components alerts both draw
 * from this, so they look the same.
 */
import { cx } from '../cx.ts';

// icon: built-in icon name; box: default look; solid: full-color look (text color included); strip: accent stripe color
export const ALERT_TYPES = {
  success: { box: 'border-success/30 bg-success/10', solid: 'bg-success text-white', strip: 'var(--color-success)', icon: 'CircleCheck', color: 'text-success dark:text-success-light' },
  info: { box: 'border-primary/30 bg-primary/10', solid: 'bg-primary text-white', strip: 'var(--color-primary)', icon: 'Info', color: 'text-primary dark:text-primary-light' },
  warning: { box: 'border-warning/50 bg-warning/15', solid: 'bg-warning text-ink', strip: 'var(--color-warning)', icon: 'CircleAlert', color: 'text-amber-600 dark:text-warning' },
  error: { box: 'border-danger/30 bg-danger/10', solid: 'bg-danger text-white', strip: 'var(--color-danger)', icon: 'CircleX', color: 'text-danger dark:text-danger-light' },
} as const;

/** The look of one alert type (an entry of ALERT_TYPES). */
export type AlertTypeLook = (typeof ALERT_TYPES)[keyof typeof ALERT_TYPES];

/** Options of alertSetup(). */
export interface AlertSetupOptions {
  type?: string;
  variant?: string;
  banner?: boolean;
  showIcon?: boolean;
  description?: boolean;
}

// ALERT_TYPES looked up by any type name (an unknown one gives undefined)
const TYPE_BY_NAME: Partial<Record<string, AlertTypeLook>> = ALERT_TYPES;

/** Fixed classes: the clipping wrapper inside the root, content and action. */
export const ALERT_PARTS = {
  clip: 'overflow-hidden',
  content: 'min-w-0 flex-1',
  action: 'shrink-0',
};

/**
 * Resolved settings: type defaults to 'info' ('warning' when banner), variant to 'accent' ('soft'
 * when banner), showIcon to banner; big = there is a description.
 */
export function alertSetup({ type: typeProp, variant: variantProp, banner = false, showIcon, description = false }: AlertSetupOptions) {
  const type = typeProp ?? (banner ? 'warning' : 'info');
  const variant = variantProp ?? (banner ? 'soft' : 'accent');
  const t = TYPE_BY_NAME[type] ?? ALERT_TYPES.info;
  return { type, variant, t, banner, big: !!description, showIcon: showIcon ?? banner, solid: variant === 'solid', accent: variant === 'accent' };
}

export type AlertSetup = ReturnType<typeof alertSetup>;

/**
 * Root classes: grid rows 1fr -> 0fr lets the box shrink smoothly when closed.
 */
export function alertRootLook(closing: boolean): string {
  return cx('grid transition-[grid-template-rows,opacity] duration-200', closing ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100');
}

/**
 * The box: classes and the accent stripe color.
 */
export function alertBoxLook({ t, solid, accent, banner, big }: AlertSetup): { className: string; style: Record<string, string> | undefined } {
  const className = cx(
    'flex gap-3 text-sm',
    solid ? t.solid : 'text-ink dark:text-ink-dark',
    solid ? 'border-transparent' : accent ? 'border-line bg-surface shadow-sm dark:border-line-dark dark:bg-surface-dark' : t.box,
    banner ? 'border-0 px-4 py-2' : cx('rounded-lg border', big ? 'px-5 py-4' : 'px-4 py-2'),
    accent && 'border-l-4',
    big ? 'items-start' : 'items-center'
  );
  return { className, style: accent ? { borderLeftColor: t.strip } : undefined };
}

export function alertIconLook({ t, solid, big }: AlertSetup): string {
  return cx('flex shrink-0', !solid && t.color, big ? 'mt-0.5 [&_svg]:size-6' : '[&_svg]:size-4');
}

export function alertMessageLook({ big }: AlertSetup): string {
  return cx(big && 'mb-1 text-base font-medium');
}

export function alertDescriptionLook({ solid }: AlertSetup): string {
  return solid ? 'opacity-85' : 'text-ink/75 dark:text-ink-dark/75';
}

export function alertCloseLook({ solid }: AlertSetup): string {
  return cx(
    'flex shrink-0 cursor-pointer items-center rounded transition-colors [&_svg]:size-4',
    solid ? 'opacity-70 hover:opacity-100' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
  );
}
