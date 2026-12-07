import { Children, Fragment } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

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
 * @param {object} classNames / styles                  class / style per part: root, item, split
 *                                                      (parts carry data-slot="space-<part>")
 * Defaults for every Space can come from <ConfigProvider components={{ Space: {...} }}>.
 */
export default function Space(props) {
  const {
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
    classNames,
    styles,
    children,
    ...rest
  } = useComponentProps('Space', props);
  const isVertical = (vertical ? 'vertical' : (orientation ?? direction)) === 'vertical';
  const [h, v] = Array.isArray(size) ? size.map(toPx) : [toPx(size), toPx(size)];
  const items = Children.toArray(children).filter((c) => c !== null && c !== undefined && c !== false);
  const between = split ?? separator;
  const alignment = align ?? (isVertical ? undefined : 'center');
  const slot = slots('space', { className, style, classNames, styles });
  // computed once, shared by every item
  const itemProps = slot('item', 'min-w-0');
  const splitProps = slot('split', 'flex items-center');

  return (
    <div
      {...rest}
      {...slot('root', cx('inline-flex', isVertical ? 'flex-col' : 'flex-row', wrap && !isVertical && 'flex-wrap', ALIGN[alignment]), { columnGap: h, rowGap: v })}
    >
      {items.map((child, i) => (
        <Fragment key={child.key ?? i}>
          {between && i > 0 && <span {...splitProps}>{between}</span>}
          <div {...itemProps}>{child}</div>
        </Fragment>
      ))}
    </div>
  );
}
