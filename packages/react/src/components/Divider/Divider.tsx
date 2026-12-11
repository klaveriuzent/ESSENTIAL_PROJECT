import { dividerLook, dividerMargin, dividerPlacement } from '@klaveriuzent/essential-ui-core/recipes/divider.js';
import type { DividerPart, DividerSize, DividerTitlePlacement, DividerType, DividerVariant } from '@klaveriuzent/essential-ui-core/recipes/divider.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';

export type { DividerPart, DividerSize, DividerTitlePlacement, DividerType, DividerVariant };

export interface DividerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<DividerPart> {
  /** Direction of the line: horizontal between sections, vertical between inline items. @default 'horizontal' */
  type?: DividerType;
  /**
   * Direction of the line ('horizontal' | 'vertical', same as type), or where the title sits
   * ('left' | 'right' | 'center', same as titlePlacement).
   */
  orientation?: DividerType | 'left' | 'right' | 'center' | 'start' | 'end';
  /** Shorthand for type="vertical". */
  vertical?: boolean;
  /** Where the title sits on the line. @default 'center' */
  titlePlacement?: DividerTitlePlacement | 'left' | 'right';
  /** Distance between the title and the edge when it sits at the start or end (number = px). */
  orientationMargin?: number | string;
  /** Line style. @default 'solid' */
  variant?: DividerVariant;
  /** Dashed line (same as variant="dashed"). @default false */
  dashed?: boolean;
  /** Plain title: normal weight and body text size, instead of a heading-like title. @default false */
  plain?: boolean;
  /** Space above and below a horizontal line: small 8px, middle 16px, large 24px. @default 'large' */
  size?: DividerSize;
  /** Title in the line (horizontal only). */
  children?: ReactNode;
}

/**
 * A line between sections of a page or a form (with an optional title in it), or a short vertical
 * line between inline items such as links in a toolbar.
 * Defaults for every Divider can come from <ConfigProvider components={{ Divider: {...} }}>.
 */
export default function Divider(props: DividerProps) {
  const {
    type,
    orientation,
    vertical,
    titlePlacement,
    orientationMargin,
    variant,
    dashed = false,
    plain = false,
    size = 'large',
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Divider', props);
  const direction: DividerType = vertical || type === 'vertical' || orientation === 'vertical' ? 'vertical' : 'horizontal';
  const placement = dividerPlacement(titlePlacement ?? (orientation === 'horizontal' || orientation === 'vertical' ? undefined : orientation));
  const hasTitle = direction === 'horizontal' && children !== undefined && children !== null && children !== false && children !== '';
  const look = dividerLook({
    type: direction,
    hasTitle,
    titlePlacement: placement,
    variant: variant ?? (dashed ? 'dashed' : 'solid'),
    plain,
    size,
    margin: dividerMargin(orientationMargin),
  });
  const slot = slots('divider', { className, style, classNames, styles });
  return (
    // with a title the line is a heading-like label, so it stays readable text instead of a separator
    // (a separator's content is not read by screen readers)
    <div role={hasTitle ? undefined : 'separator'} aria-orientation={hasTitle ? undefined : direction} {...rest} {...slot('root', look.root)}>
      {hasTitle && (
        <>
          <span aria-hidden="true" {...slot('rail', look.railStart, look.railStartStyle)} />
          <span {...slot('content', look.content)}>{children}</span>
          <span aria-hidden="true" {...slot('rail', look.railEnd, look.railEndStyle)} />
        </>
      )}
    </div>
  );
}
