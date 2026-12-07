import { createContext, useContext, useState } from 'react';
import { cx } from '../../lib/cx.js';
import { ConfigContext } from '../ConfigProvider/context.js';

/** Form-wide settings (Form size / disabled / variant are inherited by every field). */
export const FormConfigContext = createContext({});

/** Per Form.Item: validation status, the id that links the label to the control, and the label's own id. */
export const FormItemContext = createContext({});

/**
 * size / disabled / variant from ConfigProvider `components` presets of a field (later names win),
 * e.g. useFieldPreset('Input', 'Input.Password'). Pass the result as `preset` to useFieldProps so a
 * preset sits under the Form's settings instead of over them.
 */
export function useFieldPreset(...names) {
  const components = useContext(ConfigContext).components;
  const out = {};
  for (const n of names) {
    const p = components?.[n];
    if (!p) continue;
    if (p.size !== undefined) out.size = p.size;
    if (p.disabled !== undefined) out.disabled = p.disabled;
    if (p.variant !== undefined) out.variant = p.variant;
  }
  return out;
}

/**
 * Merges a field's own props with what Form / Form.Item and ConfigProvider provide.
 * Order (first set wins): the field's own prop > Form > `preset` (ConfigProvider components, see
 * useFieldPreset) > ConfigProvider componentSize / componentDisabled / variant > built-in default.
 */
export function useFieldProps({ size, disabled, status, id, variant, preset }) {
  const form = useContext(FormConfigContext);
  const item = useContext(FormItemContext);
  const config = useContext(ConfigContext);
  return {
    size: size ?? form.size ?? preset?.size ?? config.componentSize ?? 'middle',
    disabled: disabled ?? form.disabled ?? preset?.disabled ?? config.componentDisabled ?? false,
    variant: variant ?? form.variant ?? preset?.variant ?? config.variant ?? 'outlined',
    status: status ?? item.status,
    id: id ?? item.id,
    labelId: item.labelId,
  };
}

/**
 * Accessible name props for a control that is not a native input (a div with role combobox / slider /
 * group), which <label for> cannot name: its own aria-label / aria-labelledby, else the Form.Item label.
 */
export const nameProps = (ariaLabel, ariaLabelledby, labelId) => ({
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby ?? (ariaLabel ? undefined : labelId),
});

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
/**
 * Box classes shared by every text-like field. variant: outlined (default), filled (soft
 * grey background, no border until focused), borderless, underlined (only a bottom line).
 */
export function fieldBox({ status, disabled, active = false, rounded = 'rounded-md', variant = 'outlined' }) {
  const ring = (c) => `focus-within:ring-2 ${c}`;
  if (variant === 'underlined') {
    // one bottom line that changes color; no box, no ring
    return cx(
      'rounded-none border border-transparent bg-transparent text-ink transition-[color,border-color] dark:text-ink-dark',
      disabled
        ? 'cursor-not-allowed border-b-line opacity-60 dark:border-b-line-dark'
        : status === 'error'
          ? 'border-b-danger'
          : status === 'warning'
            ? 'border-b-warning'
            : active
              ? 'border-b-primary'
              : 'border-b-line hover:border-b-primary focus-within:border-b-primary dark:border-b-line-dark'
    );
  }
  if (variant === 'borderless') {
    return cx(
      'border border-transparent bg-transparent text-ink dark:text-ink-dark',
      rounded,
      disabled && 'cursor-not-allowed opacity-60',
      status === 'error' && 'text-danger',
      status === 'warning' && 'text-amber-700 dark:text-warning'
    );
  }
  if (variant === 'filled') {
    // grey until focused / opened, then a normal white field with the primary ring
    return cx(
      'border text-ink transition-[color,border-color,box-shadow,background-color] dark:text-ink-dark',
      rounded,
      disabled
        ? 'cursor-not-allowed border-transparent bg-black/[0.04] opacity-60 dark:bg-white/[0.06]'
        : status === 'error'
          ? cx('border-transparent bg-danger/10 focus-within:border-danger focus-within:bg-surface dark:focus-within:bg-surface-dark', ring('focus-within:ring-danger/20'))
          : status === 'warning'
            ? cx('border-transparent bg-warning/15 focus-within:border-warning focus-within:bg-surface dark:focus-within:bg-surface-dark', ring('focus-within:ring-warning/30'))
            : active
              ? 'border-primary bg-surface ring-2 ring-primary/20 dark:bg-surface-dark'
              : cx(
                  'border-transparent bg-black/[0.04] hover:bg-black/[0.07] focus-within:border-primary focus-within:bg-surface dark:bg-white/[0.06] dark:hover:bg-white/10 dark:focus-within:bg-surface-dark',
                  ring('focus-within:ring-primary/20')
                )
    );
  }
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
  'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/65 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/65';

/** Grey addon box used by Input / InputNumber addonBefore & addonAfter. */
export const addonClass =
  'flex shrink-0 items-center border border-line bg-page px-3 text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70';
