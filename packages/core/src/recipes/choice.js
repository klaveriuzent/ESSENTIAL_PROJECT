/*
 * Look of the kit's checkbox and radio box, shared by every framework layer: a styled native input
 * (keyboard, forms and screen readers keep working) with the mark drawn on top. Checkbox: rounded
 * square, white check on the primary fill (a dash when indeterminate). Radio: the whole circle fills,
 * with a white dot. Used by Checkbox, Radio, the Table's selection column and Transfer.
 */
import { cx } from '../cx.js';

const BASE = cx(
  'peer size-[18px] shrink-0 cursor-pointer appearance-none border-[1.5px] border-ink/30 bg-surface transition-colors',
  'enabled:hover:border-primary checked:border-primary checked:bg-primary aria-invalid:border-danger',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  'disabled:cursor-not-allowed disabled:not-checked:bg-black/5',
  'dark:border-ink-dark/30 dark:bg-surface-dark dark:disabled:not-checked:bg-white/5'
);
const SHAPE = {
  checkbox: 'rounded-[5px] indeterminate:border-primary indeterminate:bg-primary',
  radio: 'rounded-full',
};
const MARK = 'pointer-events-none absolute inset-0 m-auto text-white opacity-0 transition-opacity';

export const CHOICE_PARTS = {
  /** the wrapper around the input and its mark */
  wrapper: 'relative inline-flex shrink-0',
  /** radio: the white dot */
  dot: cx(MARK, 'size-1.5 rounded-full bg-white peer-checked:opacity-100'),
  /** checkbox: the check (shown when checked and not indeterminate) */
  check: cx(MARK, 'size-3 peer-[:checked:not(:indeterminate)]:opacity-100'),
  /** checkbox: the dash (shown when indeterminate) */
  dash: cx(MARK, 'size-3 peer-indeterminate:opacity-100'),
};

/** Classes of the native input. @param {'checkbox'|'radio'} [type] */
export const choiceInputClass = (type = 'checkbox') => cx(BASE, SHAPE[type] ?? SHAPE.checkbox);
