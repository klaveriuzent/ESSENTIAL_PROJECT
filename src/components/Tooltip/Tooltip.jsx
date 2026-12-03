import { FloatingTrigger } from '../Popover/Popover.jsx';

const PRESET_COLORS = {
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
 */
export default function Tooltip({
  title,
  placement = 'top',
  trigger = 'hover',
  open,
  onOpenChange,
  color,
  arrow = true,
  mouseEnterDelay = 0.1,
  mouseLeaveDelay = 0.1,
  children,
}) {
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
      panelStyle={background ? { background } : undefined}
      // dark mode: a lighter grey, otherwise the bubble melts into the dark page behind it
      panelClassName={`max-w-64 rounded-md px-2 py-1 text-xs leading-relaxed font-medium break-words shadow-md ${background ? '' : 'bg-neutral-800 dark:bg-neutral-600'} ${darkText ? 'text-ink' : 'text-white'}`}
      arrowClassName={background ? '' : 'bg-neutral-800 dark:bg-neutral-600'}
    >
      {children}
    </FloatingTrigger>
  );
}
