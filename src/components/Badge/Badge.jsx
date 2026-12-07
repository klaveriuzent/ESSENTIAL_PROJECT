import { NAMED_SOLID_COLORS, SOLID_COLORS, textOn } from '@klaveriuzent/essential-ui-core/colors.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

/**
 * Small count or dot. Wraps `children` (shown on its top-right corner)
 * or stands alone when there are no children.
 *
 * @param {React.ReactNode} count   number or short text
 * @param {boolean} dot             show a dot instead of the count
 * @param {string} color           theme color ('primary' | 'success' | 'danger' | ...), or a preset color name
 *                                  ('blue' | 'green' | 'gold' | ...) or any CSS color
 * @param {number} overflowCount    numbers above this show as "99+"
 * @param {boolean} showZero        show when count is 0
 * @param {string} title            tooltip text
 * @param {object} classNames / styles   class / style per part: root, indicator (the corner holder when wrapping),
 *                                  count, dot (data-slot="badge-<part>")
 * Defaults for every Badge can come from <ConfigProvider components={{ Badge: {...} }}>.
 */
export default function Badge(props) {
  const {
    count,
    dot = false,
    color = 'danger',
    overflowCount = 99,
    showZero = false,
    title,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Badge', props);
  const slot = slots('badge', { className, style, classNames, styles });
  const empty = count === undefined || count === null || count === '' || (count === 0 && !showZero);
  const hidden = dot ? count === 0 && !showZero : empty;
  const colors = SOLID_COLORS[color] ?? NAMED_SOLID_COLORS[color];
  // any other value is a CSS color, e.g. '#52c41a'
  const custom = colors ? undefined : { background: color, color: textOn(color) };
  const wraps = children !== undefined && children !== null && children !== false;

  const indicator = hidden ? null : dot ? (
    <span title={title} {...slot('dot', cx('block size-2 rounded-full', colors, wraps && 'ring-2 ring-surface dark:ring-surface-dark'), custom)} />
  ) : (
    <span
      title={title ?? (typeof count === 'object' ? undefined : String(count))}
      {...slot(
        'count',
        cx(
          'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold whitespace-nowrap',
          colors,
          wraps && 'ring-2 ring-surface dark:ring-surface-dark'
        ),
        custom
      )}
    >
      {typeof count === 'number' && count > overflowCount ? `${overflowCount}+` : count}
    </span>
  );

  if (!wraps)
    return (
      indicator && (
        <span {...rest} {...slot('root', 'inline-flex')}>
          {indicator}
        </span>
      )
    );
  return (
    <span {...rest} {...slot('root', 'relative isolate inline-flex')}>
      {children}
      {indicator && <span {...slot('indicator', 'absolute top-0 right-0 z-10 translate-x-1/2 -translate-y-1/2')}>{indicator}</span>}
    </span>
  );
}
