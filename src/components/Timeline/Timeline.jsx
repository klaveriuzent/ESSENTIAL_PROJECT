import { Loader2 } from 'lucide-react';
import { cx } from '../../lib/cx.js';

// named colors plus the theme names
const COLORS = {
  blue: 'var(--color-primary)',
  primary: 'var(--color-primary)',
  green: 'var(--color-success)',
  success: 'var(--color-success)',
  red: 'var(--color-danger)',
  danger: 'var(--color-danger)',
  gray: 'var(--color-secondary)',
  secondary: 'var(--color-secondary)',
  orange: 'var(--color-warning)',
  warning: 'var(--color-warning)',
  info: 'var(--color-info)',
};

/**
 * Vertical list of events in time order.
 *
 * @param {{children, label?, color?, dot?, position?}[]} items
 *        color: 'blue' | 'green' | 'red' | 'gray' (or a theme color / any CSS color)
 *        dot:   custom icon instead of the circle
 *        label: text on the other side of the line (e.g. a date)
 * @param {'left'|'right'|'alternate'} mode   where the content goes relative to the line
 * @param {boolean|React.ReactNode} pending   adds a last "in progress" item
 * @param {React.ReactNode} pendingDot
 * @param {boolean} reverse                   newest first
 */
export default function Timeline({ items = [], mode, pending, pendingDot, reverse = false, className }) {
  let list = items.map((item) => ({ ...item }));
  if (pending) {
    list.push({ children: pending === true ? null : pending, dot: pendingDot ?? <Loader2 className="size-3.5 animate-spin text-primary" />, pending: true });
  }
  if (reverse) list = list.reverse();

  // With labels and no mode, labels go left and content right.
  const hasLabel = list.some((i) => i.label);
  const effectiveMode = mode ?? (hasLabel ? 'left' : undefined);
  const twoSided = effectiveMode === 'alternate' || hasLabel || effectiveMode === 'right';

  return (
    <ul className={cx('isolate text-sm text-ink dark:text-ink-dark', className)}>
      {list.map((item, i) => {
        const last = i === list.length - 1;
        const color = COLORS[item.color ?? 'blue'] ?? item.color;
        // which side the content is on: right of the line by default
        const contentRight =
          effectiveMode === 'right' ? item.position === 'right' : effectiveMode === 'alternate' ? (item.position ? item.position === 'right' : i % 2 === 0) : item.position !== 'left';

        const dot = (
          <span className="relative z-10 flex size-4 items-center justify-center [:where(&)_svg]:size-4" style={{ color }}>
            {item.dot ?? <span className="size-2.5 rounded-full border-2 bg-surface dark:bg-surface-dark" style={{ borderColor: color }} />}
          </span>
        );
        const axis = (
          <span className="relative flex w-4 shrink-0 justify-center">
            {/* reaches into the item padding (pb-5) so it connects to the next dot */}
            {!last && <span className="absolute top-5 -bottom-4.5 w-0.5 bg-line dark:bg-line-dark" />}
            <span className="mt-0.5">{dot}</span>
          </span>
        );
        const content = <div className={cx('min-w-0', item.pending && 'text-ink/55 dark:text-ink-dark/55')}>{item.children}</div>;
        const label = item.label && <div className="text-ink/55 dark:text-ink-dark/55">{item.label}</div>;

        if (!twoSided) {
          return (
            <li key={item.key ?? i} className={cx('flex gap-3', !last && 'pb-5')}>
              {axis}
              <div className="min-w-0 flex-1">{content}</div>
            </li>
          );
        }

        // two-sided: [left half] axis [right half]
        const left = contentRight ? label : content;
        const right = contentRight ? content : label;
        return (
          <li key={item.key ?? i} className={cx('grid grid-cols-[1fr_auto_1fr] gap-3', !last && 'pb-5')}>
            <div className="min-w-0 text-right">{left}</div>
            {axis}
            <div className="min-w-0">{right}</div>
          </li>
        );
      })}
    </ul>
  );
}
