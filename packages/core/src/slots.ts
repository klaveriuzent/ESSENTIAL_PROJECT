import { tw } from './tw.ts';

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

/**
 * CSS properties for an element, e.g. a React style object.
 * `any` on purpose: an interface type such as React's CSSProperties is only assignable to an index
 * signature whose values are `any`, so `Record<string, unknown>` would reject a real style object.
 */
export type StyleObject = Record<string, any>;

/**
 * Classes or styles per part name. `any` for the same reason as StyleObject: a component's own
 * `ClassNames` / `Styles` interface has no index signature.
 */
export type PartMap = Record<string, any>;

export interface SlotOptions {
  /** Extra classes for the root part. */
  className?: string;
  /** Extra style for the root part. */
  style?: StyleObject;
  /** Classes per part name, e.g. { root: '...', header: '...' }. */
  classNames?: PartMap;
  /** Style objects per part name. */
  styles?: PartMap;
}

/** Props for one part's element. */
export interface SlotProps {
  /** "card" for the root, "card-header" for the header part, ... */
  'data-slot': string;
  className?: string;
  style?: StyleObject;
}

export interface SlotHelpers {
  /** Only the class of a part. */
  cls: (part: string, base?: string) => string;
  /** Only the style of a part. */
  sty: (part: string, base?: StyleObject) => StyleObject | undefined;
}

export type Slot = ((part: string, base?: string, baseStyle?: StyleObject) => SlotProps) & SlotHelpers;

/** The props mergeProps looks at; everything else is copied as is. */
interface MergeableProps {
  className?: string;
  style?: StyleObject;
  classNames?: PartMap;
  styles?: PartMap;
  [key: string]: unknown;
}

const isObj = (v: unknown): v is StyleObject => v !== null && typeof v === 'object' && !Array.isArray(v);

function mergeClassMap(a: PartMap | undefined, b: PartMap | undefined): PartMap | undefined {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = a[k] && v ? tw(a[k], v) : (v ?? a[k]);
  return out;
}

function mergeStyleMap(a: PartMap | undefined, b: PartMap | undefined): PartMap | undefined {
  if (!a) return b;
  if (!b) return a;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(a[k]) && isObj(v) ? { ...a[k], ...v } : (v ?? a[k]);
  return out;
}

/** `props` over a preset: undefined props keep the preset value; className / style / classNames / styles merge.
 * @param preset Preset props, e.g. from ConfigProvider `components`.
 * @param props The props given where the component is used.
 */
export function mergeProps<P extends object, T extends object>(preset: P | null | undefined, props: T): Omit<P, keyof T> & T {
  if (!preset) return props as Omit<P, keyof T> & T;
  const pre = preset as MergeableProps;
  const own = props as MergeableProps;
  const out: MergeableProps = { ...pre };
  for (const k in own) if (own[k] !== undefined) out[k] = own[k];
  if (pre.className && own.className) out.className = tw(pre.className, own.className);
  if (pre.style && own.style) out.style = { ...pre.style, ...own.style };
  if (pre.classNames && own.classNames) out.classNames = mergeClassMap(pre.classNames, own.classNames);
  if (pre.styles && own.styles) out.styles = mergeStyleMap(pre.styles, own.styles);
  return out as Omit<P, keyof T> & T;
}

/**
 * Part helpers for one component instance. slot(part, baseClass, baseStyle) gives the props for that
 * part's element: { 'data-slot', className, style }. The root part also takes className / style.
 * slot.cls(part, base) / slot.sty(part, base) give only the class / style.
 * @param name The component's slot name, e.g. "card".
 */
export function slots(name: string, { className, style, classNames, styles }: SlotOptions = {}): Slot {
  const cls = (part: string, base?: string): string => {
    const own = classNames?.[part];
    return part === 'root' ? tw(base, own, className) : own ? tw(base, own) : base || '';
  };
  const sty = (part: string, base?: StyleObject): StyleObject | undefined => {
    const own = styles?.[part];
    const extra = part === 'root' ? style : undefined;
    if (!own && !extra) return base;
    return { ...base, ...own, ...extra };
  };
  const slot = (part: string, base?: string, baseStyle?: StyleObject): SlotProps => {
    const c = cls(part, base);
    const s = sty(part, baseStyle);
    const out: SlotProps = { 'data-slot': part === 'root' ? name : `${name}-${part}` };
    if (c) out.className = c;
    if (s) out.style = s;
    return out;
  };
  slot.cls = cls;
  slot.sty = sty;
  return slot;
}
