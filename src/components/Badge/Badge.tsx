import { BADGE_PARTS, badgeCountText, badgeHidden, badgeIndicatorLook } from '@klaveriuzent/essential-ui-core/recipes/badge.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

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
  const hidden = badgeHidden({ count, dot, showZero });
  const wraps = children !== undefined && children !== null && children !== false;
  const look = badgeIndicatorLook({ color, dot, wraps });

  const indicator = hidden ? null : dot ? (
    <span title={title} {...slot('dot', look.className, look.style)} />
  ) : (
    <span title={title ?? (typeof count === 'object' ? undefined : String(count))} {...slot('count', look.className, look.style)}>
      <span className={BADGE_PARTS.value}>{badgeCountText(count, overflowCount)}</span>
    </span>
  );

  if (!wraps)
    return (
      indicator && (
        <span {...rest} {...slot('root', BADGE_PARTS.root)}>
          {indicator}
        </span>
      )
    );
  return (
    <span {...rest} {...slot('root', BADGE_PARTS.rootWrapping)}>
      {children}
      {indicator && <span {...slot('indicator', BADGE_PARTS.indicator)}>{indicator}</span>}
    </span>
  );
}
