import { Fragment } from 'react';
import { pickResponsive, useBreakpoint } from '../../lib/breakpoints.js';
import { cx } from '../../lib/cx.js';

const DEFAULT_COLUMN = { xxl: 4, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 };

/** Number of columns for the current window width; `column` may be a number or { xs, sm, md, lg, xl, xxl }. */
function useColumns(column) {
  const screens = useBreakpoint();
  return pickResponsive(column, screens, 1);
}

/** Splits items into rows of `columns` spans; the last item of a row stretches to fill it  */
function toRows(items, columns) {
  const rows = [];
  let row = [];
  let used = 0;
  items.forEach((item, i) => {
    const want = item.span === 'filled' ? columns - used : Math.min(item.span ?? 1, columns);
    if (used + want > columns && row.length) {
      row.at(-1).span += columns - used;
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push({ ...item, span: item.span === 'filled' ? columns - used : want });
    used += row.at(-1).span;
    if (used >= columns || i === items.length - 1) {
      row.at(-1).span += columns - used;
      rows.push(row);
      row = [];
      used = 0;
    }
  });
  return rows;
}

/** Bordered cell padding per size, split per side so cells can drop one side without class conflicts. */
const CELL_PAD = {
  default: { x: 'px-6', t: 'pt-4', b: 'pb-4' },
  middle: { x: 'px-6', t: 'pt-3', b: 'pb-3' },
  small: { x: 'px-4', t: 'pt-2', b: 'pb-2' },
};

/**
 * Read-only key/value details.
 *
 * @param {{key?, label, children, span?}[]} items   span: columns this item takes, or 'filled' for the rest of the row
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra          content on the right of the title (e.g. an Edit button)
 * @param {boolean} bordered               rows in a box with lines between them
 * @param {number|{xs,sm,md,lg,xl,xxl}} column   items per row (responsive by default)
 * @param {'vertical'|'horizontal'} layout  vertical: small caps label above the value (default without
 *                                         bordered); horizontal: label beside the value (default with bordered)
 * @param {'default'|'middle'|'small'} size
 * @param {boolean} colon                  ":" after labels (horizontal, not bordered)
 * @param {object} labelStyle / contentStyle
 */
export default function Descriptions({
  items = [],
  title,
  extra,
  bordered = false,
  column = DEFAULT_COLUMN,
  layout: layoutProp,
  size = 'default',
  colon = false,
  labelStyle,
  contentStyle,
  className,
}) {
  const columns = useColumns(column);
  const rows = toRows(items, columns);
  const vertical = (layoutProp ?? (bordered ? 'horizontal' : 'vertical')) === 'vertical';
  const labelText = 'text-ink/65 dark:text-ink-dark/65';
  // small caps label: the kit's look for field names (also used by the clean Table header)
  const capsLabel = 'text-xs font-medium tracking-wide uppercase text-ink/65 dark:text-ink-dark/65';

  const header = (title || extra) && (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="min-w-0 text-base font-semibold break-words">{title}</div>
      {extra && <div className="shrink-0">{extra}</div>}
    </div>
  );

  if (!bordered) {
    // plain: label above (or beside) the value in a grid cell
    return (
      <div className={cx('text-sm text-ink dark:text-ink-dark', className)}>
        {header}
        <div className="grid gap-x-6" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {rows.flat().map((item, i) => (
            <div
              key={item.key ?? i}
              style={{ gridColumn: `span ${item.span}` }}
              className={cx(vertical ? 'flex flex-col gap-1' : 'flex gap-2', size === 'small' ? 'pb-3' : size === 'middle' ? 'pb-4' : 'pb-5')}
            >
              <span className={cx('shrink-0 break-words', vertical ? capsLabel : cx('max-w-[45%]', labelText))} style={labelStyle}>
                {item.label}
                {colon && !vertical && ':'}
              </span>
              <span className={cx('min-w-0 break-words', vertical && 'font-medium')} style={contentStyle}>
                {item.children}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // bordered: a box with a line between rows (no cell grid, no grey label column);
  // horizontal = label cell + value cell, vertical = small label above its value
  const rowLine = 'border-t border-line first:border-t-0 dark:border-line-dark';
  const p = CELL_PAD[size] ?? CELL_PAD.default;
  // leading-5 gives the small label the same line box as the value, so both start on one line
  const labelCell = cx(p.x, 'text-left align-top leading-5', capsLabel);
  const valueCell = cx(p.x, 'align-top font-medium [overflow-wrap:anywhere]');

  return (
    <div className={cx('text-sm text-ink dark:text-ink-dark', className)}>
      {header}
      <div className="overflow-hidden rounded-lg border border-line dark:border-line-dark">
        <table className="w-full border-collapse">
          <tbody>
            {rows.map((row, r) =>
              vertical ? (
                <Fragment key={r}>
                  <tr className={rowLine}>
                    {row.map((item, i) => (
                      <th key={item.key ?? i} colSpan={item.span} className={cx(labelCell, p.t, 'pb-1')} style={labelStyle}>
                        {item.label}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {row.map((item, i) => (
                      <td key={item.key ?? i} colSpan={item.span} className={cx(valueCell, p.b)} style={contentStyle}>
                        {item.children}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ) : (
                <tr key={r} className={rowLine}>
                  {row.map((item, i) => (
                    <Fragment key={item.key ?? i}>
                      <th className={cx(labelCell, p.t, p.b, 'w-px sm:whitespace-nowrap')} style={labelStyle}>
                        {item.label}
                      </th>
                      <td colSpan={item.span * 2 - 1} className={cx(valueCell, p.t, p.b)} style={contentStyle}>
                        {item.children}
                      </td>
                    </Fragment>
                  ))}
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
