import { createContext, useContext, useState } from 'react';
import { cx } from '../../lib/cx.js';

/** Form-wide settings (Form size / disabled are inherited by every field). */
export const FormConfigContext = createContext({});

/** Per Form.Item: validation status and the id that links the label to the control. */
export const FormItemContext = createContext({});

/** Merges a field's own props with what Form / Form.Item provide. */
export function useFieldProps({ size, disabled, status, id }) {
  const form = useContext(FormConfigContext);
  const item = useContext(FormItemContext);
  return {
    size: size ?? form.size ?? 'middle',
    disabled: disabled ?? form.disabled ?? false,
    status: status ?? item.status,
    id: id ?? item.id,
  };
}

/** Controlled when `value` is not undefined (null counts as controlled and empty), otherwise internal state. */
export function useControlled(value, defaultValue) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  return [controlled ? value : inner, (v) => !controlled && setInner(v)];
}

/** Change event for values that don't come from a native input (e.g. allowClear). */
export const fakeEvent = (value, name) => ({ target: { value, name }, currentTarget: { value, name }, type: 'change' });

export const FIELD_SIZES = {
  small: { h: 'h-6', text: 'text-sm', px: 'px-2', pl: 'pl-2' },
  middle: { h: 'h-8', text: 'text-sm', px: 'px-3', pl: 'pl-3' },
  large: { h: 'h-10', text: 'text-base', px: 'px-3', pl: 'pl-3' },
};

/**
 * Classes for a field box (border, focus ring, status, disabled).
 * `rounded` is passed explicitly so addon variants never fight with rounded-md;
 * `active` shows the focus look while a popup (e.g. Select list) is open.
 */
export function fieldBox({ status, disabled, active = false, rounded = 'rounded-md' }) {
  return cx(
    'border text-ink transition-[color,border-color,box-shadow] dark:text-ink-dark',
    rounded,
    disabled ? 'bg-page dark:bg-page-dark' : 'bg-surface dark:bg-surface-dark',
    disabled
      ? 'cursor-not-allowed border-line opacity-60 dark:border-line-dark'
      : status === 'error'
        ? 'border-danger focus-within:ring-2 focus-within:ring-danger/20'
        : status === 'warning'
          ? 'border-warning focus-within:ring-2 focus-within:ring-warning/30'
          : active
            ? 'border-primary ring-2 ring-primary/20'
            : 'border-line hover:border-primary focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 dark:border-line-dark'
  );
}

/**
 * Fields fill their container (w-full) unless the caller sets a width class (w-40, w-[120px], ...).
 * Both together would fight, since Tailwind does not resolve conflicts by class order.
 */
export const fullWidthUnless = (className) => (/(^|\s)w-/.test(className ?? '') ? '' : 'w-full');

/** The bare <input> inside a field box. */
export const innerInput =
  'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/40 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/40';

/** Grey addon box used by Input / InputNumber addonBefore & addonAfter. */
export const addonClass =
  'flex shrink-0 items-center border border-line bg-page px-3 text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70';
