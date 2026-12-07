import { createContext, useContext, useState } from 'react';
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

// Field classes (box, sizes, inner input, addon) live in the core package, so every framework layer
// draws the same field.
export { FIELD_SIZES, addonClass, fieldBox, fullWidthUnless, innerInput } from '@klaveriuzent/essential-ui-core/recipes/field.js';
