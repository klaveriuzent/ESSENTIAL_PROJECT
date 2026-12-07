/** A class string, or a falsy value that is skipped. */
export type ClassValue = string | false | 0 | null | undefined;

/**
 * Join class names, skipping empty/false values. cx('a', ok && 'b')
 */
export const cx = (...classes: ClassValue[]): string => classes.filter(Boolean).join(' ');

// tw(base, ...overrides): like cx, but a later layer wins over the defaults for the same property
export { tw } from './tw.ts';

/**
 * Tailwind does not let the later class win: with "mb-5 mb-0" the stylesheet order decides. So a
 * component's default utility is dropped when the user's className already sets that property:
 *   cx(unless(className, 'mb-5', MARGIN_BOTTOM), className)
 * Only classes without a variant count: "md:mb-0" still keeps "mb-5" below md, which is correct.
 * @param className The user's className.
 * @param defaults The default classes to keep when the user does not set the property.
 * @param pattern Matches a class that sets the property (e.g. MARGIN_BOTTOM).
 * @returns `defaults`, or '' when className already sets the property.
 */
export function unless(className: string | null | undefined, defaults: string, pattern: RegExp): string {
  const own = String(className ?? '')
    .split(/\s+/)
    .map((c) => c.replace(/^!/, '')) // "!mb-0" (important) counts too
    .filter((c) => c && !c.includes(':'));
  return own.some((c) => pattern.test(c)) ? '' : defaults;
}

// Common property groups for unless().
export const MARGIN_Y = /^-?(m|my|mt|mb)-/;
export const MARGIN_BOTTOM = /^-?(m|my|mb)-/;
export const PADDING = /^p[xytrblse]?-/;
export const PADDING_Y = /^(p|py|pt|pb)-/;
export const ROUNDED = /^rounded(-|$)/;
export const SHADOW = /^shadow(-|$)/;
export const DISPLAY = /^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|hidden|contents|table|flow-root)$/;
export const WIDTH = /^(w|size)-/;
export const HEIGHT = /^(h|size)-/;
