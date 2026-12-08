import { FloatingTrigger, bubbleProps, bubbleSlots } from '../Popover/Popover.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import type { BubbleAliasProps, FloatingTriggerProp, Placement } from '../Popover/Popover.tsx';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Theme color names a Tooltip takes besides any CSS color. */
export type TooltipPresetColor = 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'secondary';

/** Parts of a Tooltip (classNames / styles keys; data-slot="tooltip-<part>"); popup = root. */
export type TooltipPart = 'root' | 'arrow' | 'popup';

export interface TooltipProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'color' | 'className' | 'style' | 'children'>,
    PartProps<TooltipPart>,
    BubbleAliasProps {
  /** Hint content; empty = not shown */
  title?: ReactNode;
  /** 12 positions; flips when it does not fit. @default 'top' */
  placement?: Placement;
  /** How it opens (hover also opens on keyboard focus). @default 'hover' */
  trigger?: FloatingTriggerProp;
  /** Open state (controlled) */
  open?: boolean;
  /** Called when the tooltip opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Theme color name or any CSS color */
  color?: TooltipPresetColor | (string & {});
  /** Show the arrow. @default true */
  arrow?: boolean;
  /** Show delay (seconds). @default 0.1 */
  mouseEnterDelay?: number;
  /** Hide delay (seconds). @default 0.1 */
  mouseLeaveDelay?: number;
  /** The element the hint belongs to */
  children?: ReactNode;
}

const PRESET_COLORS: Record<string, string | undefined> = {
  primary: 'var(--color-primary)',
  success: 'var(--color-success)',
  danger: 'var(--color-danger)',
  warning: 'var(--color-warning)',
  info: 'var(--color-info)',
  secondary: 'var(--color-secondary)',
};

/**
 * Small dark hint shown on hover / keyboard focus.
 *
 * @param {React.ReactNode} title          the hint; empty = no tooltip
 * @param {string} placement               top (default), topLeft, topRight, bottom..., left, leftTop, leftBottom, right...
 * @param {'hover'|'focus'|'click'|string[]} trigger
 * @param {boolean} open / onOpenChange    controlled
 * @param {string} color                   theme color name or any CSS color
 * @param {boolean} arrow
 * @param {number} mouseEnterDelay / mouseLeaveDelay   seconds
 * @param {object} classNames / styles     class / style per part: root (the bubble), arrow
 *                                         (parts carry data-slot="tooltip-<part>"); popup = root
 * @param {string} popupClassName / {object} popupStyle   same as className / style
 * Defaults for every Tooltip can come from <ConfigProvider components={{ Tooltip: {...} }}>.
 */
export default function Tooltip(props: TooltipProps) {
  const {
    title,
    placement = 'top',
    trigger = 'hover',
    open,
    onOpenChange,
    color,
    arrow = true,
    mouseEnterDelay = 0.1,
    mouseLeaveDelay = 0.1,
    className,
    style,
    classNames,
    styles,
    popupClassName,
    popupStyle,
    children,
    ...rest // id, aria-*, data-* reach the bubble
  } = useComponentProps('Tooltip', props);
  const slot = bubbleSlots('tooltip', { className, style, classNames, styles, popupClassName, popupStyle });
  const background = color ? (PRESET_COLORS[color] ?? color) : undefined;
  const darkText = color === 'warning' || color === 'info';
  return (
    <FloatingTrigger
      trigger={trigger}
      placement={placement}
      open={open}
      onOpenChange={onOpenChange}
      arrow={arrow}
      mouseEnterDelay={mouseEnterDelay}
      mouseLeaveDelay={mouseLeaveDelay}
      role="tooltip"
      zIndex={1070}
      popup={title}
      {...bubbleProps(
        slot,
        // dark mode: a lighter grey, otherwise the bubble melts into the dark page behind it
        cx('max-w-64 rounded-md px-2 py-1 text-xs leading-relaxed font-medium break-words shadow-md', !background && 'bg-neutral-800 dark:bg-neutral-600', darkText ? 'text-ink' : 'text-white'),
        // the arrow takes the bubble's color, also one set through classNames / styles
        'bg-inherit',
        rest,
        background ? { background } : undefined
      )}
    >
      {children}
    </FloatingTrigger>
  );
}
