import { tw } from './tw.js';

/*
 * Customizing a component, in three layers (later wins):
 *   1. the component's own defaults
 *   2. a preset from <ConfigProvider components={{ Card: { size: 'small', classNames: { header: '...' } } }}>
 *   3. the props given where the component is used
 *
 * Parts: every component marks its root and inner parts with data-slot ("card", "card-header", ...) and
 * takes `classNames` / `styles` keyed by part name ({ root, header, body, ... }) next to className / style.
 *
 * In a component:
 *   export default function Card(props) {
 *     const { title, size = 'default', className, style, classNames, styles, ...rest } = useComponentProps('Card', props);
 *     const slot = slots('card', { className, style, classNames, styles });
 *     return (
 *       <div {...slot('root', 'rounded-md border ...')} {...rest}>
 *         <div {...slot('header', 'flex items-center ...')}>{title}</div>
 *         // when the class / style go to a child component instead of an element:
 *         <Space className={slot.cls('extra', 'ml-auto')} style={slot.sty('extra')} />
 */

/** @typedef {Record<string, any>} StyleObject CSS properties for an element, e.g. a React style object. */

/**
 * @typedef {object} SlotOptions
 * @property {string} [className] Extra classes for the root part.
 * @property {StyleObject} [style] Extra style for the root part.
 * @property {Record<string, any>} [classNames] Classes per part name, e.g. { root: '...', header: '...' }.
 * @property {Record<string, any>} [styles] Style objects per part name.
 */

/**
 * @typedef {object} SlotProps Props for one part's element.
 * @property {string} data-slot "card" for the root, "card-header" for the header part, ...
 * @property {string} [className]
 * @property {StyleObject} [style]
 */

/**
 * @typedef {object} SlotHelpers
 * @property {(part: string, base?: string) => string} cls Only the class of a part.
 * @property {(part: string, base?: StyleObject) => StyleObject | undefined} sty Only the style of a part.
 */

/** @typedef {((part: string, base?: string, baseStyle?: StyleObject) => SlotProps) & SlotHelpers} Slot */

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function mergeClassMap(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = a[k] && v ? tw(a[k], v) : (v ?? a[k]);
  return out;
}

function mergeStyleMap(a, b) {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(a[k]) && isObj(v) ? { ...a[k], ...v } : (v ?? a[k]);
  return out;
}

/** `props` over a preset: undefined props keep the preset value; className / style / classNames / styles merge.
 * @template {object} P
 * @template {object} T
 * @param {P | null | undefined} preset Preset props, e.g. from ConfigProvider `components`.
 * @param {T} props The props given where the component is used.
 * @returns {Omit<P, keyof T> & T}
 */
export function mergeProps(preset, props) {
  if (!preset) return props;
  const out = { ...preset };
  for (const k in props) if (props[k] !== undefined) out[k] = props[k];
  if (preset.className && props.className) out.className = tw(preset.className, props.className);
  if (preset.style && props.style) out.style = { ...preset.style, ...props.style };
  if (preset.classNames && props.classNames) out.classNames = mergeClassMap(preset.classNames, props.classNames);
  if (preset.styles && props.styles) out.styles = mergeStyleMap(preset.styles, props.styles);
  return out;
}

/**
 * Part helpers for one component instance. slot(part, baseClass, baseStyle) gives the props for that
 * part's element: { 'data-slot', className, style }. The root part also takes className / style.
 * slot.cls(part, base) / slot.sty(part, base) give only the class / style.
 * @param {string} name The component's slot name, e.g. "card".
 * @param {SlotOptions} [options]
 * @returns {Slot}
 */
export function slots(name, { className, style, classNames, styles } = {}) {
  const cls = (part, base) => {
    const own = classNames?.[part];
    return part === 'root' ? tw(base, own, className) : own ? tw(base, own) : base || '';
  };
  const sty = (part, base) => {
    const own = styles?.[part];
    const extra = part === 'root' ? style : undefined;
    if (!own && !extra) return base;
    return { ...base, ...own, ...extra };
  };
  const slot = (part, base, baseStyle) => {
    const c = cls(part, base);
    const s = sty(part, baseStyle);
    const out = { 'data-slot': part === 'root' ? name : `${name}-${part}` };
    if (c) out.className = c;
    if (s) out.style = s;
    return out;
  };
  slot.cls = cls;
  slot.sty = sty;
  return slot;
}
