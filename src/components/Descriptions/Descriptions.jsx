import { Fragment, useEffect, useState } from 'react';
import { cx } from '../../lib/cx.js';

// screen breakpoints
const BREAKPOINTS = [
  ['xxl', 1600],
  ['xl', 1200],
  ['lg', 992],
  ['md', 768],
  ['sm', 576],
  ['xs', 0],
];
const DEFAULT_COLUMN = { xxl: 4, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 };

/** Number of columns for the current window width; `column` may be a number or { xs, sm, md, lg, xl, xxl }. */
function useColumns(column) {
  const pick = () => {
    if (typeof column === 'number') return column;
    const w = window.innerWidth;
    for (const [name, min] of BREAKPOINTS) {
      if (w >= min && column[name] !== undefined) return column[name];
    }
    return 1;
  };
  const [count, setCount] = useState(pick);
  useEffect(() => {
    if (typeof column === 'number') return setCount(column);
    const onResize = () => setCount(pick());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [JSON.stringify(column)]); // eslint-disable-line react-hooks/exhaustive-deps
  return count;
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

const PAD = {
  default: 'px-6 py-4',
  middle: 'px-6 py-3',
  small: 'px-4 py-2',
};

/**
 * Read-only key/value details.
 *
 * @param {{key?, label, children, span?}[]} items   span: columns this item takes, or 'filled' for the rest of the row
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra          content on the right of the title (e.g. an Edit button)
 * @param {boolean} bordered               table-like look
 * @param {number|{xs,sm,md,lg,xl,xxl}} column   items per row (responsive by default)
 * @param {'horizontal'|'vertical'} layout  label beside or above the value
 * @param {'default'|'middle'|'small'} size
 * @param {boolean} colon                  ":" after labels (not bordered)
 * @param {object} labelStyle / contentStyle
 */
export default function Descriptions({
  items = [],
  title,
  extra,
  bordered = false,
  column = DEFAULT_COLUMN,
  layout = 'horizontal',
  size = 'default',
  colon = true,
  labelStyle,
  contentStyle,
  className,
}) {
  const columns = useColumns(column);
  const rows = toRows(items, columns);
  const vertical = layout === 'vertical';
  const pad = PAD[size] ?? PAD.default;
  const labelText = 'text-ink/55 dark:text-ink-dark/55';

  const header = (title || extra) && (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="text-base font-semibold">{title}</div>
      {extra && <div className="shrink-0">{extra}</div>}
    </div>
  );

  if (!bordered) {
    // plain: each item is "Label: value" in a grid cell
    return (
      <div className={cx('text-sm text-ink dark:text-ink-dark', className)}>
        {header}
        <div className="grid gap-x-6" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {rows.flat().map((item, i) => (
            <div
              key={item.key ?? i}
              style={{ gridColumn: `span ${item.span}` }}
              className={cx(vertical ? 'flex flex-col gap-1' : 'flex gap-2', size === 'small' ? 'pb-2' : size === 'middle' ? 'pb-3' : 'pb-4')}
            >
              <span className={cx('shrink-0', labelText)} style={labelStyle}>
                {item.label}
                {colon && !vertical && ':'}
              </span>
              <span className="min-w-0 break-words" style={contentStyle}>
                {item.children}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // bordered: a table; horizontal = label cell + value cell, vertical = label row above value row
  const cellBorder = 'border border-line dark:border-line-dark';
  const labelCell = cx(cellBorder, pad, 'bg-page text-left font-normal dark:bg-page-dark', labelText);
  const valueCell = cx(cellBorder, pad, 'break-words');

  return (
    <div className={cx('text-sm text-ink dark:text-ink-dark', className)}>
      {header}
      <div className="overflow-hidden rounded-lg border border-line dark:border-line-dark">
        {/* inner table borders collapse into the rounded outer border */}
        <table className="-m-px w-[calc(100%+2px)] border-collapse">
          <tbody>
            {rows.map((row, r) =>
              vertical ? (
                <Fragment key={r}>
                  <tr>
                    {row.map((item, i) => (
                      <th key={item.key ?? i} colSpan={item.span} className={labelCell} style={labelStyle}>
                        {item.label}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {row.map((item, i) => (
                      <td key={item.key ?? i} colSpan={item.span} className={valueCell} style={contentStyle}>
                        {item.children}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ) : (
                <tr key={r}>
                  {row.map((item, i) => (
                    <Fragment key={item.key ?? i}>
                      <th className={cx(labelCell, 'w-px whitespace-nowrap')} style={labelStyle}>
                        {item.label}
                      </th>
                      <td colSpan={item.span * 2 - 1} className={valueCell} style={contentStyle}>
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
