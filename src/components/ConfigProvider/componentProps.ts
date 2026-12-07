import { useContext } from 'react';
import type { CSSProperties } from 'react';
import { ConfigContext } from './context.ts';
import { mergeProps, slots as coreSlots } from '@klaveriuzent/essential-ui-core/slots.js';

// merging and part helpers live in the core package (shared by every framework layer)
export { mergeProps };

/*
 * Types for the parts of a component. A component names its parts once and uses them for its props
 * and for slots():
 *   type ButtonPart = 'root' | 'icon' | 'label' | 'spinner';
 *   export interface ButtonProps extends PartProps<ButtonPart> { ... }   // className, style, classNames, styles
 *   const slot = slots('button', { className, style, classNames, styles });  // Slot<ButtonPart>
 *   <span {...slot('icon', 'base classes')}>   // slot('typo') is a type error
 */

/** Class per part, e.g. { root: '...', header: '...' }. */
export type PartClassNames<P extends string> = Partial<Record<P, string>>;

/** Style object per part. */
export type PartStyles<P extends string> = Partial<Record<P, CSSProperties>>;

/** The className / style / classNames / styles props of a component whose parts are P. */
export interface PartProps<P extends string> {
  /** Extra class on the outer element; your classes win over the built-in ones for the same property */
  className?: string;
  /** Extra style on the outer element */
  style?: CSSProperties;
  /** Class per part; each part carries data-slot="<component>-<part>" (the outer element data-slot="<component>") */
  classNames?: PartClassNames<P>;
  /** Style per part (same parts as classNames) */
  styles?: PartStyles<P>;
}

/**
 * A style object that may also set CSS variables: { '--col': '25%', width: 10 }. React passes the
 * `--*` keys through as custom properties; CSSProperties alone rejects them.
 */
export type CSSVarStyle = CSSProperties & { [variable: `--${string}`]: string | number | undefined };

/** What slots() takes: the root's className / style and the per-part maps. */
export interface SlotOptions<P extends string> {
  className?: string;
  style?: CSSProperties;
  classNames?: PartClassNames<P>;
  styles?: PartStyles<P>;
}

/** Props for one part's element: spread them on it. */
export interface SlotProps {
  /** "card" for the root, "card-header" for the header part, ... */
  'data-slot': string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Part helpers of one component instance (the result of slots()).
 * slot(part, baseClass, baseStyle) gives { 'data-slot', className, style } for that part's element;
 * slot.cls / slot.sty give only the class / style (for a part drawn by a child component).
 */
export interface Slot<P extends string> {
  (part: P, base?: string, baseStyle?: CSSProperties): SlotProps;
  /** Only the class of a part. */
  cls(part: P, base?: string): string;
  /** Only the style of a part. */
  sty(part: P, base?: CSSProperties): CSSProperties | undefined;
}

/**
 * Part helpers for one component instance; the part names come from the classNames / styles types.
 * The core function, typed with React's style objects.
 * @param name The component's slot name, e.g. "card".
 */
export const slots = coreSlots as <P extends string = string>(name: string, options?: SlotOptions<P>) => Slot<P>;

/**
 * The component's props with the nearest ConfigProvider `components[name]` preset under them.
 * `name` is a ComponentPresetName ('Button', 'Input.TextArea', ...); typed as string so a component's
 * own type does not depend on the list of all components while it is being worked out.
 */
export function useComponentProps<P extends object>(name: string, props: P): P {
  const presets: Partial<Record<string, object>> | undefined = useContext(ConfigContext).components;
  const preset = presets?.[name];
  return preset ? (mergeProps(preset, props) as P) : props;
}
