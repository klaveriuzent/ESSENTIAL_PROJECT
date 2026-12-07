import { useContext } from 'react';
import { ConfigContext } from './context.js';
import { tw } from '../../lib/tw.js';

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

/** `props` over a preset: undefined props keep the preset value; className / style / classNames / styles merge. */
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

/** The component's props with the nearest ConfigProvider `components[name]` preset under them. */
export function useComponentProps(name, props) {
  const preset = useContext(ConfigContext).components?.[name];
  return preset ? mergeProps(preset, props) : props;
}

/**
 * Part helpers for one component instance. slot(part, baseClass, baseStyle) gives the props for that
 * part's element: { 'data-slot', className, style }. The root part also takes className / style.
 * slot.cls(part, base) / slot.sty(part, base) give only the class / style.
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
