import { createElement } from 'react';
import { flexLook } from '@klaveriuzent/essential-ui-core/recipes/flex.js';
import type { FlexGap, FlexPart, FlexWrap } from '@klaveriuzent/essential-ui-core/recipes/flex.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, ElementType, HTMLAttributes, ReactNode } from 'react';

export type { FlexGap, FlexPart, FlexWrap };

export interface FlexProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<FlexPart> {
  /** Items stacked from top to bottom (flex-direction: column). @default false */
  vertical?: boolean;
  /** Same as vertical when 'vertical'. */
  orientation?: 'horizontal' | 'vertical';
  /** Wrap items onto the next line: true or a flex-wrap value. @default false */
  wrap?: FlexWrap;
  /** justify-content: flex-start, center, flex-end, space-between, space-around, space-evenly, ... */
  justify?: CSSProperties['justifyContent'];
  /** align-items: flex-start, center, flex-end, baseline, stretch, ... */
  align?: CSSProperties['alignItems'];
  /** The flex value of the box itself, e.g. 1 or "1 1 auto". */
  flex?: CSSProperties['flex'];
  /** Space between items: small 8px, middle 16px, large 24px, a number of pixels or any CSS length. */
  gap?: FlexGap;
  /** The element to render. @default 'div' */
  component?: ElementType;
  children?: ReactNode;
}

/**
 * A flex box for laying out a row or a column of items with a gap: toolbars, a title with actions,
 * form buttons, cards side by side. Space wraps every item in its own box; Flex lays the items out as
 * they are. Defaults for every Flex can come from <ConfigProvider components={{ Flex: {...} }}>.
 */
export default function Flex(props: FlexProps): ReactNode {
  const {
    vertical,
    orientation,
    wrap,
    justify,
    align,
    flex,
    gap,
    component = 'div',
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Flex', props);
  const look = flexLook({ vertical: vertical ?? orientation === 'vertical', wrap, justify, align, flex: flex as string | number | undefined, gap });
  const slot = slots('flex', { className, style, classNames, styles });
  return createElement(component, { ...rest, ...slot('root', look.className, look.style as CSSProperties | undefined) }, children);
}
