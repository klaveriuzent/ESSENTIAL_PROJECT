import { Children, Fragment } from 'react';
import { DISPLAY, cx, unless } from '../../lib/cx.js';

const SIZES = { small: 8, middle: 16, large: 24 };
const ALIGN = { start: 'items-start', end: 'items-end', center: 'items-center', baseline: 'items-baseline' };

const toPx = (s) => (typeof s === 'number' ? s : (SIZES[s] ?? SIZES.small));

/**
 * Even spacing between inline elements: <Space><Button/><Button/></Space>
 *
 * @param {'small'|'middle'|'large'|number|Array} size   gap; [horizontal, vertical] when wrapping. Default 'small' (8px)
 * @param {'horizontal'|'vertical'} direction           `orientation` and `vertical` work too
 * @param {'start'|'end'|'center'|'baseline'} align     default 'center' when horizontal
 * @param {boolean} wrap                                wrap to the next line (horizontal only)
 * @param {React.ReactNode} split                       element between items, e.g. a divider (v6: `separator`)
 */
export default function Space({
  size = 'small',
  direction,
  orientation,
  vertical,
  align,
  wrap = false,
  split,
  separator,
  className,
  style,
  children,
  ...rest
}) {
  const isVertical = (vertical ? 'vertical' : (orientation ?? direction)) === 'vertical';
  const [h, v] = Array.isArray(size) ? size.map(toPx) : [toPx(size), toPx(size)];
  const items = Children.toArray(children).filter((c) => c !== null && c !== undefined && c !== false);
  const between = split ?? separator;
  const alignment = align ?? (isVertical ? undefined : 'center');

  return (
    <div
      {...rest}
      className={cx(unless(className, 'inline-flex', DISPLAY), isVertical ? 'flex-col' : 'flex-row', wrap && !isVertical && 'flex-wrap', ALIGN[alignment], className)}
      style={{ columnGap: h, rowGap: v, ...style }}
    >
      {items.map((child, i) => (
        <Fragment key={child.key ?? i}>
          {between && i > 0 && <span className="flex items-center">{between}</span>}
          <div className="min-w-0">{child}</div>
        </Fragment>
      ))}
    </div>
  );
}
