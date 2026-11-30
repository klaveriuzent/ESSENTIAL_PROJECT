import { SOLID_COLORS } from '../../lib/colors.js';
import { cx } from '../../lib/cx.js';

/**
 * Small count or dot. Wraps `children` (shown on its top-right corner)
 * or stands alone when there are no children.
 *
 * @param {React.ReactNode} count   number or short text
 * @param {boolean} dot             show a dot instead of the count
 * @param {'primary'|'secondary'|'success'|'danger'|'warning'|'info'} color
 * @param {number} overflowCount    numbers above this show as "99+"
 * @param {boolean} showZero        show when count is 0
 * @param {string} title            tooltip text
 */
export default function Badge({ count, dot = false, color = 'danger', overflowCount = 99, showZero = false, title, className, children }) {
  const empty = count === undefined || count === null || count === '' || (count === 0 && !showZero);
  const hidden = dot ? count === 0 && !showZero : empty;
  const colors = SOLID_COLORS[color] ?? SOLID_COLORS.danger;

  const indicator = hidden ? null : dot ? (
    <span title={title} className={cx('block size-2 rounded-full', colors, children !== undefined && 'ring-2 ring-surface dark:ring-surface-dark')} />
  ) : (
    <span
      title={title ?? (typeof count === 'object' ? undefined : String(count))}
      className={cx(
        'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold whitespace-nowrap',
        colors,
        children !== undefined && 'ring-2 ring-surface dark:ring-surface-dark'
      )}
    >
      {typeof count === 'number' && count > overflowCount ? `${overflowCount}+` : count}
    </span>
  );

  if (children === undefined) return indicator && <span className={cx('inline-flex', className)}>{indicator}</span>;
  return (
    <span className={cx('relative inline-flex', className)}>
      {children}
      {indicator && <span className="absolute top-0 right-0 z-10 translate-x-1/2 -translate-y-1/2">{indicator}</span>}
    </span>
  );
}
