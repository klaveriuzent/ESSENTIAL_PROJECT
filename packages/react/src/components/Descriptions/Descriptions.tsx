import { Fragment } from 'react';
import { pickResponsive, useBreakpoint } from '../../lib/breakpoints.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartClassNames, PartProps, PartStyles } from '../ConfigProvider/componentProps.ts';
import type { Responsive } from '../../lib/breakpoints.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';

/** Parts of Descriptions (classNames / styles keys; data-slot="descriptions-<part>"). */
export type DescriptionsPart = 'root' | 'header' | 'title' | 'extra' | 'view' | 'row' | 'item' | 'label' | 'content';

/** Parts an item may style on its own. */
export type DescriptionsItemPart = 'label' | 'content';

/** One label / value pair of Descriptions. */
export interface DescriptionsItem {
  /** React key; the index when left out */
  key?: Key;
  /** Label */
  label?: ReactNode;
  /** Value */
  children?: ReactNode;
  /** Columns this item takes; 'filled' = rest of the row. @default 1 */
  span?: number | 'filled';
  /** Class for this item: on the item cell (plain) or on the value cell (bordered) */
  className?: string;
  /** Style for this item: on the item cell (plain) or on the value cell (bordered) */
  style?: CSSProperties;
  /** Class of this item's label and value only; layered over the Descriptions ones */
  classNames?: PartClassNames<DescriptionsItemPart>;
  /** Style of this item's label and value only; layered over the Descriptions ones */
  styles?: PartStyles<DescriptionsItemPart>;
}

export interface DescriptionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<DescriptionsPart> {
  /** Labels and values. @default [] */
  items?: DescriptionsItem[];
  /** Title */
  title?: ReactNode;
  /** Content on the right of the title (e.g. an Edit button) */
  extra?: ReactNode;
  /** Rows in a box with lines between them. @default false */
  bordered?: boolean;
  /** Items per row, fixed or per screen size. @default { xs: 1, sm: 2, md: 3, lg: 3, xl: 3, xxl: 4 } */
  column?: Responsive<number>;
  /** Label above (vertical) or beside (horizontal) the value. @default 'vertical'; 'horizontal' when bordered */
  layout?: 'vertical' | 'horizontal';
  /** Density. @default 'default' */
  size?: 'default' | 'middle' | 'small';
  /** ":" after labels (horizontal layout, not bordered). @default false */
  colon?: boolean;
  /** Label style */
  labelStyle?: CSSProperties;
  /** Value style */
  contentStyle?: CSSProperties;
  /** Fixed label width in the horizontal layout, e.g. 160 or "30%" */
  labelWidth?: number | string;
}

/** An item placed in a row: its span is a number of columns. */
type PlacedItem = Omit<DescriptionsItem, 'span'> & { span: number };

const DEFAULT_COLUMN = { xxl: 4, xl: 3, lg: 3, md: 3, sm: 2, xs: 1 };

/** Number of columns for the current window width; `column` may be a number or { xs, sm, md, lg, xl, xxl }. */
function useColumns(column: Responsive<number>): number {
  const screens = useBreakpoint();
  return pickResponsive(column, screens, 1) ?? 1;
}

/** Splits items into rows of `columns` spans; the last item of a row stretches to fill it  */
function toRows(items: DescriptionsItem[], columns: number): PlacedItem[][] {
  const rows: PlacedItem[][] = [];
  let row: PlacedItem[] = [];
  let used = 0;
  items.forEach((item, i) => {
    const want = item.span === 'filled' ? columns - used : Math.min(item.span ?? 1, columns);
    if (used + want > columns && row.length) {
      row.at(-1)!.span += columns - used;
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push({ ...item, span: item.span === 'filled' ? columns - used : want });
    used += row.at(-1)!.span;
    if (used >= columns || i === items.length - 1) {
      row.at(-1)!.span += columns - used;
      rows.push(row);
      row = [];
      used = 0;
    }
  });
  return rows;
}

/** Bordered cell padding per size, split per side so cells can drop one side without class conflicts. */
const CELL_PAD: Record<'default' | 'middle' | 'small', { x: string; t: string; b: string }> = {
  default: { x: 'px-6', t: 'pt-4', b: 'pb-4' },
  middle: { x: 'px-6', t: 'pt-3', b: 'pb-3' },
  small: { x: 'px-4', t: 'pt-2', b: 'pb-2' },
};

/** One item's label / value props: the shared part class + style, then that item's own classNames / styles. */
function itemPart(
  name: DescriptionsItemPart,
  base: string,
  baseStyle: CSSProperties | undefined,
  item: PlacedItem,
  extraClass?: string,
  extraStyle?: CSSProperties,
): { 'data-slot': string; className: string | undefined; style: CSSProperties | undefined } {
  const own = item.classNames?.[name];
  const ownStyle = item.styles?.[name];
  const className = own || extraClass ? tw(base, own, extraClass) : base;
  const style = ownStyle || extraStyle ? { ...baseStyle, ...ownStyle, ...extraStyle } : baseStyle;
  return { 'data-slot': `descriptions-${name}`, className: className || undefined, style };
}

/**
 * Read-only key/value details.
 *
 * @param {{key?, label, children, span?, className?, style?, classNames?, styles?}[]} items   span: columns this
 *        item takes, or 'filled' for the rest of the row; className / style go on the item cell (plain) or the
 *        value cell (bordered); classNames / styles { label, content } style that item's label and value
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra          content on the right of the title (e.g. an Edit button)
 * @param {boolean} bordered               rows in a box with lines between them
 * @param {number|{xs,sm,md,lg,xl,xxl}} column   items per row (responsive by default)
 * @param {'vertical'|'horizontal'} layout  vertical: small caps label above the value (default without
 *                                         bordered); horizontal: label beside the value (default with bordered)
 * @param {'default'|'middle'|'small'} size
 * @param {boolean} colon                  ":" after labels (horizontal, not bordered)
 * @param {number|string} labelWidth       fixed label width in the horizontal layout, e.g. 160 or '30%'
 * @param {object} labelStyle / contentStyle
 * @param {object} classNames / styles     class / style per part: root, header, title, extra, view, row, item,
 *                                         label, content (data-slot="descriptions-<part>"); row is a bordered
 *                                         table row, item a cell of the plain grid
 * Defaults for every Descriptions can come from <ConfigProvider components={{ Descriptions: {...} }}>.
 */
export default function Descriptions(props: DescriptionsProps) {
  const {
    items = [],
    title,
    extra,
    bordered = false,
    column = DEFAULT_COLUMN,
    layout: layoutProp,
    size = 'default',
    colon = false,
    labelWidth,
    labelStyle: labelStyleProp,
    contentStyle,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Descriptions', props);
  const slot = slots('descriptions', { className, style, classNames, styles });
  const columns = useColumns(column);
  const rows = toRows(items, columns);
  const vertical = (layoutProp ?? (bordered ? 'horizontal' : 'vertical')) === 'vertical';
  const width = !vertical && labelWidth !== undefined && labelWidth !== null ? labelWidth : undefined;
  const labelStyle = width !== undefined ? { width, minWidth: width, maxWidth: width, ...labelStyleProp } : labelStyleProp;
  const labelText = 'text-ink/65 dark:text-ink-dark/65';
  // small caps label: the library's look for field names (also used by the clean Table header)
  const capsLabel = 'text-xs font-medium tracking-wide uppercase text-ink/65 dark:text-ink-dark/65';

  const header = (title || extra) && (
    <div {...slot('header', 'mb-4 flex items-center justify-between gap-3')}>
      <div {...slot('title', 'min-w-0 text-base font-semibold break-words')}>{title}</div>
      {extra && <div {...slot('extra', 'shrink-0')}>{extra}</div>}
    </div>
  );

  if (!bordered) {
    // plain: label above (or beside) the value in a grid cell; part classes are computed once, not per item
    const itemCls = slot.cls('item', cx(vertical ? 'flex flex-col gap-1' : 'flex gap-2', size === 'small' ? 'pb-3' : size === 'middle' ? 'pb-4' : 'pb-5'));
    const itemSty = slot.sty('item');
    const labelCls = slot.cls('label', cx('shrink-0 break-words', vertical ? capsLabel : cx(width === undefined && 'max-w-[45%]', labelText)));
    const contentCls = slot.cls('content', cx('min-w-0 break-words', vertical && 'font-medium'));
    const labelSty = slot.sty('label', labelStyle);
    const contentSty = slot.sty('content', contentStyle);
    return (
      <div {...rest} {...slot('root', 'text-sm text-ink dark:text-ink-dark')}>
        {header}
        <div {...slot('view', 'grid gap-x-6', { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` })}>
          {rows.flat().map((item, i) => (
            <div
              key={item.key ?? i}
              data-slot="descriptions-item"
              style={{ gridColumn: `span ${item.span}`, ...itemSty, ...item.style }}
              className={item.className ? tw(itemCls, item.className) : itemCls}
            >
              <span {...itemPart('label', labelCls, labelSty, item)}>
                {item.label}
                {colon && !vertical && ':'}
              </span>
              <span {...itemPart('content', contentCls, contentSty, item)}>{item.children}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // bordered: a box with a line between rows (no cell grid, no grey label column);
  // horizontal = label cell + value cell, vertical = small label above its value
  const p = CELL_PAD[size] ?? CELL_PAD.default;
  const rowCls = slot.cls('row', 'border-t border-line first:border-t-0 dark:border-line-dark');
  const valueRowCls = slot.cls('row') || undefined;
  const rowSty = slot.sty('row');
  // leading-5 gives the small label the same line box as the value, so both start on one line
  const labelCls = slot.cls(
    'label',
    cx(p.x, 'text-left align-top leading-5', capsLabel, vertical ? cx(p.t, 'pb-1') : cx(p.t, p.b, width === undefined && 'w-px sm:whitespace-nowrap'))
  );
  const contentCls = slot.cls('content', cx(p.x, 'align-top font-medium [overflow-wrap:anywhere]', vertical ? p.b : cx(p.t, p.b)));
  const labelSty = slot.sty('label', labelStyle);
  const contentSty = slot.sty('content', contentStyle);

  return (
    <div {...rest} {...slot('root', 'text-sm text-ink dark:text-ink-dark')}>
      {header}
      <div {...slot('view', 'overflow-hidden rounded-lg border border-line dark:border-line-dark')}>
        <table className="w-full border-collapse">
          <tbody>
            {rows.map((row, r) =>
              vertical ? (
                <Fragment key={r}>
                  <tr data-slot="descriptions-row" className={rowCls} style={rowSty}>
                    {row.map((item, i) => (
                      <th key={item.key ?? i} colSpan={item.span} {...itemPart('label', labelCls, labelSty, item)}>
                        {item.label}
                      </th>
                    ))}
                  </tr>
                  <tr data-slot="descriptions-row" className={valueRowCls} style={rowSty}>
                    {row.map((item, i) => (
                      <td key={item.key ?? i} colSpan={item.span} {...itemPart('content', contentCls, contentSty, item, item.className, item.style)}>
                        {item.children}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ) : (
                <tr key={r} data-slot="descriptions-row" className={rowCls} style={rowSty}>
                  {row.map((item, i) => (
                    <Fragment key={item.key ?? i}>
                      <th {...itemPart('label', labelCls, labelSty, item)}>{item.label}</th>
                      <td colSpan={item.span * 2 - 1} {...itemPart('content', contentCls, contentSty, item, item.className, item.style)}>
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
