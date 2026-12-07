/*
 * Input look, shared by every framework layer: the bordered box with its prefix / suffix / clear /
 * count parts, the addon group, the password toggle, the search button and the multi-line textarea.
 * The React and Web Components inputs both draw from this, so they look the same.
 */
import { cx } from '../cx.js';
import { FIELD_SIZES, addonClass, fieldBox } from './field.js';

/** @typedef {import('./field.js').FieldSize} FieldSize */

const iconSlot = 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4';

/** Classes of the inner parts of an input. */
export const INPUT_PARTS = {
  /** prefix and suffix */
  icon: iconSlot,
  clear: cx(iconSlot, 'cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70'),
  count: 'shrink-0 text-xs text-ink/65 dark:text-ink-dark/65',
  /** password: the app's suffix and the toggle side by side */
  toggleGroup: 'flex items-center gap-1.5',
  toggle: 'flex cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70',
  /** search: the icon button in the suffix (without enterButton) */
  searchIcon: 'flex cursor-pointer hover:text-primary dark:hover:text-primary-light',
  spinner: 'animate-spin',
  textareaRoot: 'relative w-full',
  textareaCount: 'mt-1 text-right text-xs text-ink/65 dark:text-ink-dark/65',
};

/**
 * Radius of the box next to addons.
 * @param {unknown} before
 * @param {unknown} after
 */
export const inputRadius = (before, after) => (before && after ? 'rounded-none' : before ? 'rounded-r-md' : after ? 'rounded-l-md' : 'rounded-md');

/**
 * @typedef {object} InputBoxOptions
 * @property {FieldSize} [size]
 * @property {'error' | 'warning' | '' | null} [status]
 * @property {boolean} [disabled]
 * @property {'outlined' | 'filled' | 'borderless' | 'underlined'} [variant]
 * @property {boolean} [addonBefore]
 * @property {boolean} [addonAfter]
 */

/**
 * Classes of the bordered box (the root part when there are no addons).
 * @param {InputBoxOptions} [options]
 * @returns {string}
 */
export function inputBox({ size = 'middle', status, disabled, variant, addonBefore = false, addonAfter = false } = {}) {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  const hasAddon = !!(addonBefore || addonAfter);
  return cx('flex w-full items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, rounded: hasAddon ? inputRadius(addonBefore, addonAfter) : 'rounded-md' }));
}

/**
 * Classes of the root part around the box when there are addons.
 * @param {FieldSize} [size]
 */
export const inputGroup = (size = 'middle') => cx('flex w-full', (FIELD_SIZES[size] ?? FIELD_SIZES.middle).text);

/**
 * Classes of an addon box.
 * @param {'before' | 'after'} side
 * @param {FieldSize} [size]
 */
export const inputAddon = (side, size = 'middle') =>
  cx(addonClass, (FIELD_SIZES[size] ?? FIELD_SIZES.middle).h, side === 'before' ? 'rounded-l-md border-r-0' : 'rounded-r-md border-l-0');

/**
 * Classes of the search button shown as an addon (enterButton).
 * @param {{ disabled?: boolean, size?: FieldSize }} [options]
 */
export const searchButton = ({ disabled = false, size = 'middle' } = {}) =>
  cx(
    '-mx-3 flex items-center gap-1.5 rounded-r-md bg-primary px-4 text-white [&_svg]:size-4',
    disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-primary/85',
    (FIELD_SIZES[size] ?? FIELD_SIZES.middle).h
  );

/**
 * Classes of the multi-line textarea (it is its own bordered box).
 * @param {{ size?: FieldSize, status?: 'error' | 'warning' | '' | null, disabled?: boolean, variant?: 'outlined' | 'filled' | 'borderless' | 'underlined', autoSize?: boolean }} [options]
 * @returns {string}
 */
export function textareaLook({ size = 'middle', status, disabled, variant, autoSize = false } = {}) {
  const s = FIELD_SIZES[size] ?? FIELD_SIZES.middle;
  return cx(
    'block w-full py-1.5 outline-none placeholder:text-ink/65 dark:placeholder:text-ink-dark/65',
    s.px,
    s.text,
    fieldBox({ status, disabled, variant }),
    autoSize ? 'resize-none' : 'resize-y',
    '[scrollbar-width:thin]' // its own border is the rounded box, so a thin bar keeps the corner neat
  );
}

/**
 * Height for an auto-sizing textarea: its content height, capped at maxRows (then it scrolls).
 * Call after setting the element's height to 'auto'.
 * @param {HTMLTextAreaElement} el
 * @param {number} [maxRows]
 * @returns {{ height: number, overflowY: 'auto' | 'hidden' }}
 */
export function autoSizeHeight(el, maxRows) {
  const cs = getComputedStyle(el);
  const border = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
  const content = el.scrollHeight + border;
  let height = content;
  if (maxRows) {
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    height = Math.min(content, maxRows * line + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + border);
  }
  return { height, overflowY: content > height ? 'auto' : 'hidden' };
}
