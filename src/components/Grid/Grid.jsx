import { createContext, useContext } from 'react';
import { BREAKPOINTS, pickResponsive, useBreakpoint } from '../../lib/breakpoints.js';
import { cx } from '../../lib/cx.js';

/*
 * 24-column grid: <Row gutter={16}><Col span={12} md={8}>...</Col></Row>
 * Widths are inline styles (span / 24), so no class per column count is needed.
 */

const RowContext = createContext({ gutter: [0, 0] });

const ALIGN = { top: 'items-start', middle: 'items-center', bottom: 'items-end', stretch: 'items-stretch' };
const JUSTIFY = {
  start: 'justify-start',
  end: 'justify-end',
  center: 'justify-center',
  'space-between': 'justify-between',
  'space-around': 'justify-around',
  'space-evenly': 'justify-evenly',
};

/** gutter: number | [h, v] | { xs: 8, md: 16 } | [{...}, {...}] -> [h, v] in px for the current screen. */
function resolveGutter(gutter, screens) {
  const [h, v] = Array.isArray(gutter) ? gutter : [gutter, 0];
  return [pickResponsive(h, screens, 0) ?? 0, pickResponsive(v, screens, 0) ?? 0];
}

/**
 * @param {number|object|Array} gutter   space between columns in px; [horizontal, vertical]; responsive object
 * @param {'top'|'middle'|'bottom'|'stretch'} align   vertical alignment (also a responsive object)
 * @param {'start'|'end'|'center'|'space-between'|'space-around'|'space-evenly'} justify   (also a responsive object)
 * @param {boolean} wrap   default true
 */
export function Row({ gutter = 0, align, justify, wrap = true, className, style, children, ...rest }) {
  const screens = useBreakpoint();
  const [h, v] = resolveGutter(gutter, screens);
  const a = pickResponsive(align, screens);
  const j = pickResponsive(justify, screens);
  return (
    <RowContext.Provider value={{ gutter: [h, v] }}>
      <div
        {...rest}
        className={cx('flex', wrap ? 'flex-wrap' : 'flex-nowrap', ALIGN[a], JUSTIFY[j], className)}
        style={{ marginInline: h ? -h / 2 : undefined, rowGap: v || undefined, ...style }}
      >
        {children}
      </div>
    </RowContext.Provider>
  );
}

/** flex prop -> CSS flex value (number = grow ratio, '100px' = fixed basis, 'auto' / 'none' as is). */
function flexValue(flex) {
  if (typeof flex === 'number') return `${flex} ${flex} auto`;
  if (/^\d+(\.\d+)?(px|em|rem|%)$/.test(flex)) return `0 0 ${flex}`;
  return flex;
}

/**
 * @param {number} span     columns out of 24; 0 hides the column
 * @param {number} offset   empty columns on the left
 * @param {number} order
 * @param {number} push / pull   move right / left by columns
 * @param {string|number} flex
 * @param {number|object} xs, sm, md, lg, xl, xxl   span, or { span, offset, order, push, pull, flex }, per screen
 */
export function Col({ span, offset, order, push, pull, flex, xs, sm, md, lg, xl, xxl, className, style, children, ...rest }) {
  const screens = useBreakpoint();
  const { gutter } = useContext(RowContext);

  // Base props, overridden by the largest matching breakpoint prop 
  const props = { span, offset, order, push, pull, flex };
  const sizes = { xs, sm, md, lg, xl, xxl };
  for (const [name] of [...BREAKPOINTS].reverse()) {
    const s = sizes[name];
    if (s === undefined || !screens[name]) continue;
    Object.assign(props, typeof s === 'object' ? s : { span: s });
  }

  if (props.span === 0) return null;
  const pct = (n) => `${(n / 24) * 100}%`;
  const sizeStyle =
    props.flex !== undefined
      ? { flex: flexValue(props.flex), minWidth: 0 }
      : props.span !== undefined
        ? { flex: `0 0 ${pct(props.span)}`, maxWidth: pct(props.span) }
        : { maxWidth: '100%' }; // no span: as wide as its content

  return (
    <div
      {...rest}
      className={cx('relative min-h-px', className)}
      style={{
        ...sizeStyle,
        paddingInline: gutter[0] ? gutter[0] / 2 : undefined,
        marginInlineStart: props.offset ? pct(props.offset) : undefined,
        order: props.order,
        left: props.push ? pct(props.push) : undefined,
        right: props.pull ? pct(props.pull) : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Grid.useBreakpoint(): { xs, sm, md, lg, xl, xxl } booleans for the current window width. */
const Grid = { useBreakpoint };

export default Grid;
