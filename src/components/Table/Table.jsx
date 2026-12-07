import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, ChevronUp, Columns3, Download, Filter, Minus, Plus, Printer, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import ChoiceBox from '../../lib/choiceBox.jsx';
import { getFocusable, moveFocus, trapTab } from '@klaveriuzent/essential-ui-core/focus.js';
import { inNestedPopup, useEscapeLayer } from '../../lib/overlay.js';
import DatePicker from '../DatePicker/DatePicker.jsx';
import Input from '../Input/Input.jsx';
import InputNumber from '../InputNumber/InputNumber.jsx';
import Pagination from '../Pagination/Pagination.jsx';
import Select from '../Select/Select.jsx';
import Empty from '../Empty/Empty.jsx';
import Spin from '../Spin/Spin.jsx';
import Button from '../Button/Button.jsx';
import CheckboxField from '../Checkbox/Checkbox.jsx';
import Popover from '../Popover/Popover.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { averageHeight, buildOffsets, visibleRange } from '@klaveriuzent/essential-ui-core/Table/virtualUtils.js';
import {
  aggregate,
  columnKey,
  defaultCompare,
  defaultOperator,
  exportCell,
  exportColumns,
  getValue,
  groupKeyOf,
  groupRows,
  matchesRowFilter,
  titleText,
  toCsv,
  toXlsxSheet,
  VALUELESS,
} from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronDown, ChevronUp, Columns3, Download, Filter, Minus, Plus, Printer, X };

/*
 * Table (dataSource, columns, rowKey, pagination, rowSelection, ...),
 * plus an optional filter row (filterRow + column.filterType). filterRow="menu" adds an
 * operator menu button to every filter cell (contains, starts with, is empty, ...).
 * All sorting, filtering, and paging happen on the client.
 */

const DEFAULT_LOCALE = {
  emptyText: 'No data',
  filterTitle: 'Filter',
  filterConfirm: 'OK',
  filterOperator: 'Operator',
  filterReset: 'Reset',
  selectAll: 'Select all rows on this page',
  selectRow: 'Select row',
  expand: 'Expand row',
  collapse: 'Collapse row',
  resizeColumn: 'Resize column',
  itemsPerPage: '/ page',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  all: 'All',
  yes: 'Yes',
  no: 'No',
  filterClear: 'Clear',
  columns: 'Columns',
  exportCsv: 'Export',
  exportFormatCsv: 'CSV (.csv)',
  exportFormatXlsx: 'Excel (.xlsx)',
  print: 'Print',
  subtotal: 'Subtotal',
  expandGroup: 'Show group',
  collapseGroup: 'Hide group',
  filterOperators: {
    contains: 'Contains',
    doesnotcontain: 'Does not contain',
    startswith: 'Starts with',
    endswith: 'Ends with',
    eq: 'Is equal to',
    neq: 'Is not equal to',
    gt: 'Is greater than',
    gte: 'Is greater than or equal to',
    lt: 'Is less than',
    lte: 'Is less than or equal to',
    isempty: 'Is empty',
    isnotempty: 'Is not empty',
  },
};

/** Narrowest a resizable column can be dragged to, unless column.minWidth says otherwise. */
const MIN_COLUMN_WIDTH = 48;

/** First guess of a row's height per size, before rows are measured (virtual scrolling). */
const ROW_ESTIMATE = { large: 47, middle: 39, small: 31 };

const SIZES = {
  large: 'px-4 py-3',
  middle: 'px-3 py-2',
  small: 'px-2 py-1',
};

const OPERATOR_OPTIONS = Object.entries({ eq: '=', neq: '≠', gt: '>', gte: '≥', lt: '<', lte: '≤' }).map(([value, label]) => ({
  value,
  label,
}));

/** Operators offered by the filterRow="menu" button, per filterType. */
const MENU_OPERATORS = {
  text: ['contains', 'doesnotcontain', 'startswith', 'endswith', 'eq', 'neq', 'isempty', 'isnotempty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'isempty', 'isnotempty'],
  date: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'isempty', 'isnotempty'],
  boolean: ['isempty', 'isnotempty'],
};

/**
 * The value control of a filter cell, using the kit's own fields (Select / InputNumber / DatePicker / Input).
 * Values are kept as strings ('' = empty) so matchesRowFilter treats every type the same way.
 */
function FilterValueInput({ type, value, onChange, locale, disabled, placeholder, label }) {
  if (type === 'boolean') {
    return (
      <Select
        value={value}
        disabled={disabled}
        aria-label={label}
        onChange={(v) => onChange(v)}
        options={[
          { value: '', label: locale.all },
          { value: 'true', label: locale.yes },
          { value: 'false', label: locale.no },
        ]}
      />
    );
  }
  if (type === 'number') {
    return (
      <InputNumber
        controls={false}
        value={value === '' ? null : Number(value)}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={label}
        onChange={(n) => onChange(n === null ? '' : String(n))}
      />
    );
  }
  if (type === 'date') {
    return <DatePicker value={value || null} disabled={disabled} placeholder={placeholder} aria-label={label} onChange={(v) => onChange(v ?? '')} />;
  }
  return <Input allowClear value={value} disabled={disabled} placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)} />;
}

/** Row / header selection box, same look as Checkbox and Radio. */
function Checkbox({ checked, indeterminate = false, type = 'checkbox', disabled, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <ChoiceBox ref={ref} type={type} checked={checked} disabled={disabled} className={cx('align-middle', disabled && 'opacity-40')} {...props} />;
}

/**
 * Shared logic for the filter popups: a button that opens a panel rendered in a portal (so the table's
 * scroll box can't clip it), right-aligned to the button, kept inside the viewport, closed on outside
 * click / Escape / scroll / resize. Keyboard: focus moves into the panel on open, arrows move between
 * options, Tab stays inside, and closing returns the focus to the button.
 */
function usePopover({ onOpen } = {}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);

  const close = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
    setOpen(false);
  }, []);

  const toggle = (e) => {
    e.stopPropagation();
    if (!open) {
      const r = buttonRef.current.getBoundingClientRect();
      setPos({ top: r.bottom + 4, left: r.right });
      onOpen?.();
    }
    setOpen((o) => !o);
  };

  // Keep the panel inside the viewport.
  useLayoutEffect(() => {
    if (!open || !panelRef.current || !pos) return;
    const w = panelRef.current.offsetWidth;
    const left = Math.max(8, Math.min(pos.left - w, window.innerWidth - w - 8));
    panelRef.current.style.left = `${left}px`;
  }, [open, pos]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) =>
      !panelRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target) && !inNestedPopup(e.target, panelRef.current) && close();
    const onKey = (e) => {
      if (e.key === 'Escape') return; // useEscapeLayer below
      const panel = panelRef.current;
      if (!panel?.contains(document.activeElement)) return;
      if (trapTab(e, panel)) return;
      const options = getFocusable(panel).filter((el) => el.matches('[role^=menuitem], input[type=checkbox], input[type=radio]'));
      if (options.includes(document.activeElement) && moveFocus(e, options)) e.preventDefault();
    };
    // land inside the panel (it is portaled to the end of <body>, out of the normal Tab order)
    requestAnimationFrame(() => getFocusable(panelRef.current)[0]?.focus({ preventScroll: true }));
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    // the page or the table scrolled away from the button; scrolling the panel's own list is fine
    const onScroll = (e) => !panelRef.current?.contains(e.target) && close();
    window.addEventListener('resize', close);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open, close]);

  // Escape closes only this panel, not a Modal / Drawer around the table.
  useEscapeLayer(open, close);

  return { open, pos, close, toggle, buttonRef, panelRef };
}

const panelClass =
  'z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark';

/** Filter dropdown: checkbox list + Reset / OK. */
function FilterDropdown({ column, value, onConfirm, locale, slot }) {
  const { Filter } = useIcons(ICONS);
  const [draft, setDraft] = useState(value);
  const { open, pos, close, toggle, buttonRef, panelRef } = usePopover({ onOpen: () => setDraft(value) });
  const active = value.length > 0;

  const toggleValue = (v) => setDraft((d) => (d.includes(v) ? d.filter((x) => x !== v) : [...d, v]));

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={locale.filterTitle}
        aria-expanded={open}
        onClick={toggle}
        {...slot(
          'filter',
          cx(
            'ml-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded transition-colors hover:bg-black/5 dark:hover:bg-white/10',
            active ? 'text-primary dark:text-primary-light' : 'text-ink/65 dark:text-ink-dark/65'
          )
        )}
      >
        <Filter className={cx('size-3.5', active && 'fill-current')} />
      </button>
      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            style={{ position: 'fixed', top: pos.top, left: pos.left }}
            className={cx(panelClass, 'min-w-40')}
          >
            <ul className="max-h-64 overflow-auto py-1 [scrollbar-width:thin]">
              {column.filters.map((f) => (
                <li key={String(f.value)}>
                  <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 hover:bg-black/5 dark:hover:bg-white/10">
                    <Checkbox checked={draft.includes(f.value)} onChange={() => toggleValue(f.value)} />
                    {f.text}
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex justify-between gap-2 border-t border-line px-2 py-2 dark:border-line-dark">
              <button
                type="button"
                disabled={draft.length === 0}
                onClick={() => setDraft([])}
                className="cursor-pointer rounded px-2 py-1 text-primary dark:text-primary-light hover:bg-primary/10 disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:disabled:text-ink-dark/30"
              >
                {locale.filterReset}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm(draft);
                  close();
                }}
                className="cursor-pointer rounded bg-primary px-3 py-1 text-white hover:bg-primary/90"
              >
                {locale.filterConfirm}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/** Filter row input, chosen by column.filterType. */
function FilterRowCell({ type, filter, onChange, locale, label }) {
  const set = (patch) => onChange({ operator: filter?.operator ?? defaultOperator(type), value: filter?.value ?? '', ...patch });
  const input = <FilterValueInput type={type} value={filter?.value ?? ''} onChange={(value) => set({ value })} locale={locale} label={label} />;

  if (type !== 'number' && type !== 'date') return input;
  return (
    <div className="flex gap-1">
      <Select className="w-16 shrink-0" value={filter?.operator ?? 'eq'} onChange={(operator) => set({ operator })} options={OPERATOR_OPTIONS} aria-label={`${label}: ${locale.filterOperator}`} />
      <div className="min-w-0 flex-1">{input}</div>
    </div>
  );
}

/** filterRow="menu" cell: value input + filter button that opens an operator menu. */
function FilterMenuCell({ type, filter, onChange, locale, label }) {
  const { Check, Filter, X } = useIcons(ICONS);
  const operator = filter?.operator ?? defaultOperator(type);
  const value = filter?.value ?? '';
  const valueless = VALUELESS.includes(operator);
  const active = valueless || value !== '';
  const { open, pos, close, toggle, buttonRef, panelRef } = usePopover();

  const setValue = (v) => onChange({ operator, value: v });
  const pickOperator = (op) => {
    onChange({ operator: op, value: VALUELESS.includes(op) ? '' : value });
    close();
  };
  const clear = () => {
    onChange(undefined);
    close();
  };

  const itemClass =
    'flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left whitespace-nowrap hover:bg-black/5 dark:hover:bg-white/10';

  return (
    <div className="flex gap-1">
      <div className="min-w-0 flex-1">
        <FilterValueInput
          type={type}
          value={value}
          onChange={setValue}
          locale={locale}
          label={label}
          disabled={valueless}
          placeholder={valueless ? locale.filterOperators[operator] : undefined}
        />
      </div>
      <button
        ref={buttonRef}
        type="button"
        aria-label={locale.filterTitle}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className={cx(
          'inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors',
          active
            ? 'border-primary bg-primary/10 text-primary-strong dark:text-primary-light'
            : 'border-line bg-page text-ink/70 hover:bg-black/5 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70 dark:hover:bg-white/10'
        )}
      >
        <Filter className={cx('size-3.5', active && 'fill-current')} />
      </button>
      {open &&
        createPortal(
          <div data-popup ref={panelRef} role="menu" style={{ position: 'fixed', top: pos.top, left: pos.left }} className={cx(panelClass, 'min-w-48 py-1')}>
            {(MENU_OPERATORS[type] ?? MENU_OPERATORS.text).map((op) => (
              <button
                key={op}
                type="button"
                role="menuitemradio"
                aria-checked={op === operator}
                onClick={() => pickOperator(op)}
                className={cx(itemClass, op === operator && 'text-primary dark:text-primary-light')}
              >
                <Check className={cx('size-3.5 shrink-0', op !== operator && 'invisible')} />
                {locale.filterOperators[op]}
              </button>
            ))}
            <div className="my-1 border-t border-line dark:border-line-dark" />
            <button
              type="button"
              role="menuitem"
              disabled={!filter}
              onClick={clear}
              className={cx(itemClass, 'disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:disabled:text-ink-dark/30')}
            >
              <X className="size-3.5 shrink-0" />
              {locale.filterClear}
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}

/*
 * Row tints come in two layers:
 * - the row's own background (rowClassName / onRow className, e.g. bg-warning/15) sits on the <tr>;
 * - the table's state tint (stripe, hover, selected) is a CSS variable --row-ov set on the <tr> and
 *   painted by every cell as its background color, so it adds on top of the row's own background.
 * Fixed (sticky) cells need an opaque background: they paint the surface as a background image over
 * their (inherited, hidden) row color, and repeat the row background (background-color: inherit) plus
 * the state tint (as an image) on a ::before layer behind the content.
 * The ::after layer is the edge shadow, shown only while the table is scrolled sideways.
 */
const ROW_BASE = '[--row-ov:transparent]';
const ROW_HOVER = 'hover:[--row-ov:rgb(0_0_0/0.04)] dark:hover:[--row-ov:rgb(255_255_255/0.05)]';
const ROW_STRIPE = '[--row-ov:rgb(0_0_0/0.025)] dark:[--row-ov:rgb(255_255_255/0.03)]';
const ROW_SELECTED =
  '[--row-ov:color-mix(in_oklab,var(--color-primary)_10%,transparent)] hover:[--row-ov:color-mix(in_oklab,var(--color-primary)_15%,transparent)] dark:hover:[--row-ov:color-mix(in_oklab,var(--color-primary)_15%,transparent)]';
const CELL_TINT = 'bg-[color:var(--row-ov)]';
const FIXED_BODY =
  'bg-inherit bg-[image:linear-gradient(var(--color-surface),var(--color-surface))] dark:bg-[image:linear-gradient(var(--color-surface-dark),var(--color-surface-dark))] before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:bg-inherit before:bg-[image:linear-gradient(var(--row-ov),var(--row-ov))]';
const SHADOW_LEFT =
  'after:pointer-events-none after:absolute after:inset-y-0 after:-right-2.5 after:w-2.5 after:shadow-[inset_10px_0_8px_-8px_rgb(0_0_0/0.15)]';
const SHADOW_RIGHT =
  'after:pointer-events-none after:absolute after:inset-y-0 after:-left-2.5 after:w-2.5 after:shadow-[inset_-10px_0_8px_-8px_rgb(0_0_0/0.15)]';

/** Cell styling shared with Table.Summary (padding, borders, sticky footer). */
const SummaryContext = createContext({ pad: SIZES.large, cellBorder: '', fixed: false });

/** <tfoot> content wrapper. fixed: stays visible at the bottom when scroll.y is set. */
function Summary({ fixed = false, children }) {
  const ctx = useContext(SummaryContext);
  return <SummaryContext.Provider value={{ ...ctx, fixed: !!fixed }}>{children}</SummaryContext.Provider>;
}

function SummaryRow({ children, ...rest }) {
  return <tr {...rest}>{children}</tr>;
}

/** One footer cell. Count the selection / expand columns too when using colSpan. */
function SummaryCell({ colSpan, rowSpan, align = 'left', className, children }) {
  const { pad, cellBorder, fixed } = useContext(SummaryContext);
  return (
    <td
      colSpan={colSpan}
      rowSpan={rowSpan}
      className={cx(
        cellBorder,
        pad,
        'bg-page font-semibold dark:bg-page-dark',
        align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left',
        // top line separates it from the rows scrolling underneath
        fixed && 'sticky bottom-0 z-10 border-t',
        className
      )}
    >
      {children}
    </td>
  );
}

Summary.Row = SummaryRow;
Summary.Cell = SummaryCell;

/** A virtual-window row: re-renders only when its item, position or the table's row version changes. */
const VirtualRow = memo(
  ({ item, n, render }) => render(item, n),
  (a, b) => a.item === b.item && a.n === b.n && a.version === b.version
);

/** Empty row standing in for the rows above / below the virtual window. */
function Spacer({ height, colSpan }) {
  return (
    <tr aria-hidden="true">
      <td colSpan={colSpan} style={{ height, padding: 0, border: 0 }} />
    </tr>
  );
}

/** Part props (data-slot, className, style) with props given by onHeaderRow / onHeaderCell on top. */
function mergeOwn(part, own) {
  if (!own) return part;
  return {
    ...part,
    ...own,
    className: own.className ? tw(part.className, own.className) : part.className,
    style: own.style ? { ...part.style, ...own.style } : part.style,
  };
}

/** Square +/- button of an expandable row. */
function ExpandIcon({ expanded, onClick, label }) {
  const { Minus, Plus } = useIcons(ICONS);
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={expanded}
      onClick={onClick}
      className="inline-flex size-[17px] cursor-pointer items-center justify-center rounded-sm border border-line bg-surface align-middle text-ink/70 transition-colors hover:border-primary hover:text-primary dark:hover:text-primary-light dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/70"
    >
      {expanded ? <Minus className="size-3" strokeWidth={2.5} /> : <Plus className="size-3" strokeWidth={2.5} />}
    </button>
  );
}

/**
 * @param {object[]} dataSource
 * @param {object[]} columns          see the Column table in the docs
 * @param {string|(record) => any} rowKey
 * @param {false|object} pagination   Pagination props (pageSize, showSizeChanger, showTotal, showQuickJumper, ...); false hides it
 * @param {object} rowSelection       { type?, selectedRowKeys?, defaultSelectedRowKeys?, onChange?, getCheckboxProps? }
 * @param {{x?: number|string|true, y?: number|string}} scroll
 * @param {'large'|'middle'|'small'} size
 * @param {boolean} bordered         lines around every cell; always on when a column is resizable
 * @param {boolean} loading
 * @param {boolean|'menu'} filterRow  filter row below the header; 'menu' adds an operator menu button per cell
 * @param {(pageData) => ReactNode} title   content above the table
 * @param {(pageData) => ReactNode} footer  content below the table
 * @param {(record, index) => object} onRow props for each <tr>, e.g. { onClick, onDoubleClick, className, style }
 * @param {(columns, index) => object} onHeaderRow  props for a header <tr> (index 0 = titles, 1 = filter row)
 * @param {string|(record, index) => string} rowClassName  classes for a body row, e.g. 'bg-warning/15' to mark
 *                                    low stock. A background shows on fixed columns too and stays under the
 *                                    stripe / hover / selected tint
 * @param {(pagination, filters, sorter) => void} onChange
 * @param {object} locale             override built-in texts
 * @param {object} expandable         { expandedRowRender, rowExpandable?, expandedRowKeys?, defaultExpandedRowKeys?,
 *                                      defaultExpandAllRows?, onExpand?, onExpandedRowsChange?, expandRowByClick?,
 *                                      columnWidth?, columnTitle?, showExpandColumn? }
 * @param {(pageData) => ReactNode} summary  footer rows inside the table (Table.Summary.Row / Table.Summary.Cell)
 * @param {boolean} striped          every other row slightly shaded
 * @param {'filled'|'clean'} variant   header look; both use small uppercase muted titles with a firmer line
 *                                    under them. filled (default): a soft grey header band; clean: no fill
 * @param {boolean|{fit?: boolean}} resizable  drag a column's right edge to change its width (column.resizable
 *                                    overrides it). Other columns keep their width and the table may scroll
 *                                    sideways; { fit: true } keeps the table as wide as its container instead,
 *                                    so the other columns give or take the space
 * @param {(column, width) => void} onColumnResize  after a column was resized by the user
 * @param {string|string[]|(record) => any} groupBy   group rows under a header row (dataIndex or function);
 *                                    columns with `aggregate` get a subtotal row per group
 * @param {(key, rows) => ReactNode} groupRender   group header text, default the key
 * @param {boolean} columnChooser     toolbar button to show / hide columns (column.hidden starts one hidden)
 * @param {(hiddenKeys) => void} onHiddenColumnsChange
 * @param {boolean|{filename?, separator?, formats?}} exportable   toolbar button that downloads the filtered,
 *                                    sorted rows as CSV and / or Excel (formats: ['csv'] default, ['xlsx'],
 *                                    ['csv', 'xlsx'] shows a menu). column.exportValue gives the plain value of a
 *                                    rendered column, column.exportNumFmt a number format for Excel ('#,##0')
 * @param {boolean|{rowHeight?, overscan?}} virtual   render only the rows in view (plus overscan), for tens of
 *                                    thousands of rows; needs scroll.y (480 when missing). Rows may differ in
 *                                    height (expanded rows, groups): each is measured once it has been shown
 * @param {boolean|{title?}} printable   toolbar button that prints the filtered, sorted rows as a plain table
 * @param {object} classNames / styles   class / style per part: root, title, toolbar, container, scroll, table,
 *                                    thead, header-row, header-cell, filter-row, filter-cell, sorter, filter,
 *                                    tbody, row, cell, selection, expand, expanded-row, expanded-cell, group-row,
 *                                    subtotal-row, empty, summary, footer, pagination, loading
 *                                    (parts carry data-slot="table-<part>")
 * Column extras: className (header and body cells), onCell(record, index) -> <td> props (className, style,
 * onClick, colSpan / rowSpan; 0 hides the cell), onHeaderCell(column) -> <th> props.
 * Defaults for every Table can come from <ConfigProvider components={{ Table: {...} }}>.
 */
export default function Table(props) {
  const {
  dataSource = [],
  columns = [],
  rowKey = 'key',
  pagination: paginationProp,
  rowSelection,
  scroll,
  size = 'large',
  bordered: borderedProp = false,
  loading = false,
  filterRow = false,
  title,
  footer,
  onRow,
  rowClassName,
  onChange,
  locale: localeProp,
  expandable,
  summary,
  resizable = false,
  onColumnResize,
  striped = false,
  variant = 'filled',
  groupBy,
  groupRender,
  columnChooser = false,
  onHiddenColumnsChange,
  exportable = false,
  printable = false,
  virtual = false,
  onHeaderRow,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
  style,
  classNames,
  styles,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Table', props);
  const slot = slots('table', { className, style, classNames, styles });
  // texts: defaults < ConfigProvider locale.Table < locale prop (filterOperators merge per operator)
  const { ChevronDown, ChevronUp, Columns3, Download, Printer } = useIcons(ICONS);
  const locale = useComponentLocale('Table', DEFAULT_LOCALE, localeProp);
  const FilterCell = filterRow === 'menu' ? FilterMenuCell : FilterRowCell;
  const pagination = paginationProp === false ? null : { ...paginationProp };
  // Without a key field, fall back to the record's position in dataSource (not on the current page),
  // so a selected / expanded row stays the same row across pages, sorting and filtering.
  const dataIndex = useMemo(() => new Map(dataSource.map((r, i) => [r, i])), [dataSource]);
  const getKey = (record) => (typeof rowKey === 'function' ? rowKey(record) : (record[rowKey] ?? dataIndex.get(record)));

  const allCols = columns.map((c, i) => ({ ...c, _key: columnKey(c, i) }));
  // column chooser: hidden columns drop out of the header, body, export and print
  const [hiddenKeys, setHiddenKeys] = useState(() => allCols.filter((c) => c.hidden).map((c) => c._key));
  const cols = allCols.filter((c) => !hiddenKeys.includes(c._key));
  // Resizable columns always get the bordered look: the column lines show where to drag.
  const bordered = borderedProp || cols.some((c) => c.resizable ?? !!resizable);

  // --- state (uncontrolled, "default*" props seed it) ---
  const [sorter, setSorter] = useState(() => {
    const c = cols.find((col) => col.defaultSortOrder);
    return c ? { columnKey: c._key, order: c.defaultSortOrder } : null;
  });
  const [filters, setFilters] = useState(() =>
    Object.fromEntries(cols.filter((c) => c.defaultFilteredValue).map((c) => [c._key, c.defaultFilteredValue]))
  );
  const [rowFilters, setRowFilters] = useState({});
  const [innerPage, setInnerPage] = useState(pagination?.defaultCurrent ?? 1);
  const [innerPageSize, setInnerPageSize] = useState(pagination?.pageSize ?? pagination?.defaultPageSize ?? 10);
  const [innerSelected, setInnerSelected] = useState(rowSelection?.defaultSelectedRowKeys ?? []);
  const [innerExpanded, setInnerExpanded] = useState(() =>
    expandable?.defaultExpandAllRows
      ? dataSource.map((r) => [r, getKey(r)]).filter(([r]) => expandable.rowExpandable?.(r) ?? true).map(([, k]) => k)
      : (expandable?.defaultExpandedRowKeys ?? [])
  );

  // pagination.pageSize seeds the size and follows prop changes; the size changer can still change it.
  useEffect(() => {
    if (pagination?.pageSize) setInnerPageSize(pagination.pageSize);
  }, [pagination?.pageSize]);
  const pageSize = innerPageSize;
  const selectedKeys = rowSelection?.selectedRowKeys ?? innerSelected;
  // Set lookups keep selection fast with tens of thousands of rows
  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

  // --- data pipeline: filter -> sort -> page ---
  const processed = useMemo(() => {
    let rows = dataSource.filter((record) =>
      cols.every((c) => {
        const chosen = filters[c._key];
        if (chosen?.length && c.filters) {
          const test = c.onFilter ?? ((v, r) => getValue(r, c.dataIndex) === v);
          if (!chosen.some((v) => test(v, record))) return false;
        }
        if (filterRow && c.filterType !== false && c.dataIndex !== undefined) {
          return matchesRowFilter(getValue(record, c.dataIndex), rowFilters[c._key], c.filterType ?? 'text');
        }
        return true;
      })
    );
    const sortCol = sorter && cols.find((c) => c._key === sorter.columnKey);
    if (sortCol) {
      const cmp =
        typeof sortCol.sorter === 'function'
          ? sortCol.sorter
          : (a, b) => defaultCompare(getValue(a, sortCol.dataIndex), getValue(b, sortCol.dataIndex));
      const dir = sorter.order === 'descend' ? -1 : 1;
      rows = [...rows].sort((a, b) => dir * cmp(a, b));
    }
    // grouped: rows of one group sit together (groups in order of first appearance, sort kept inside)
    if (groupBy) rows = groupRows(rows, groupBy).flatMap((g) => g.rows);
    return rows;
    // cols is rebuilt every render; columns identity is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSource, columns, filters, rowFilters, filterRow, sorter, groupBy]);

  const total = processed.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(pagination?.current ?? innerPage, pageCount);
  const paged = !!pagination;
  const pageData = useMemo(() => (paged ? processed.slice((current - 1) * pageSize, current * pageSize) : processed), [processed, paged, current, pageSize]);

  // --- groups: header row per group on the page, subtotal row when a column has `aggregate` ---
  const [collapsedGroups, setCollapsedGroups] = useState([]);
  const groupMap = useMemo(() => (groupBy ? new Map(groupRows(processed, groupBy).map((g) => [g.key, g.rows])) : null), [processed, groupBy]);
  const aggCols = cols.filter((c) => c.aggregate);
  // memoized: with tens of thousands of rows these lists must not be rebuilt on every scroll frame
  const aggCount = aggCols.length;
  const displayRows = useMemo(() => {
    const displayRows = [];
    if (groupBy) {
      let prev;
      let started = false;
      pageData.forEach((record, index) => {
        const k = groupKeyOf(record, groupBy);
        if (!started || k !== prev) {
          if (started && aggCount) displayRows.push({ group: 'total', key: prev });
          displayRows.push({ group: 'head', key: k });
          prev = k;
          started = true;
        }
        if (!collapsedGroups.includes(k)) displayRows.push({ record, index });
      });
      if (started && aggCount) displayRows.push({ group: 'total', key: prev });
    } else {
      pageData.forEach((record, index) => displayRows.push({ record, index }));
    }
    return displayRows;
  }, [pageData, groupBy, collapsedGroups, aggCount]);
  const toggleGroup = (k) => setCollapsedGroups((list) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]));
  const formatAggregate = (c, v, rows) =>
    c.aggregateRender ? c.aggregateRender(v, rows) : typeof v === 'number' ? (Number.isInteger(v) ? v : Math.round(v * 100) / 100).toLocaleString() : v;

  // --- toolbar: column chooser, CSV export, print ---
  const hasToolbar = columnChooser || exportable || printable;
  const toggleColumn = (k) => {
    const next = hiddenKeys.includes(k) ? hiddenKeys.filter((x) => x !== k) : [...hiddenKeys, k];
    setHiddenKeys(next);
    onHiddenColumnsChange?.(next);
  };
  const exportOpt = typeof exportable === 'object' ? exportable : {};
  const formats = exportOpt.formats?.length ? exportOpt.formats : ['csv'];
  const downloadXlsx = async () => {
    const bytes = await writeXlsx([toXlsxSheet(cols, processed, exportOpt.sheetName ?? 'Sheet1')]);
    downloadBytes(bytes, `${exportOpt.filename ?? 'table'}.xlsx`);
  };
  const [exportOpen, setExportOpen] = useState(false);
  const download = (format) => {
    setExportOpen(false);
    return format === 'xlsx' ? downloadXlsx() : downloadCsv();
  };
  const downloadCsv = () => {
    const opt = exportOpt;
    // the byte order mark makes Excel read the file as UTF-8 (accents, "Rp", ...)
    const blob = new Blob(['\ufeff' + toCsv(cols, processed, opt.separator)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${opt.filename ?? 'table'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const printRows = () => {
    const opt = typeof printable === 'object' ? printable : {};
    const ec = exportColumns(cols);
    const esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    const head = ec.map((c) => `<th${c.align === 'right' ? ' class="r"' : ''}>${esc(titleText(c))}</th>`).join('');
    const body = processed
      .map((r, i) => `<tr>${ec.map((c) => `<td${c.align === 'right' ? ' class="r"' : ''}>${esc(exportCell(r, c, i))}</td>`).join('')}</tr>`)
      .join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(opt.title ?? '')}</title><style>
      body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:16px;margin:0 0 12px}
      table{border-collapse:collapse;width:100%}th,td{border:1px solid #d1d5db;padding:4px 8px;text-align:left}
      th{background:#f3f4f6}.r{text-align:right}</style></head><body>${opt.title ? `<h1>${esc(opt.title)}</h1>` : ''}
      <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`;
    // print from a hidden frame so the page itself stays as it is
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    doc.open();
    doc.write(html);
    doc.close();
    const remove = () => frame.remove();
    frame.contentWindow.addEventListener('afterprint', remove);
    setTimeout(remove, 60000);
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };
  const visibleCount = cols.length;
  const toolbar = hasToolbar && (
    <div {...slot('toolbar', 'ml-auto flex flex-wrap items-center gap-2')}>
      {columnChooser && (
        <Popover
          trigger="click"
          placement="bottomRight"
          arrow={false}
          content={
            <div className="-mx-2 flex flex-col">
              {allCols.map((c) => {
                const shown = !hiddenKeys.includes(c._key);
                return (
                  // whole row is the click / hover area, not just the label text
                  <CheckboxField
                    key={c._key}
                    checked={shown}
                    disabled={shown && visibleCount === 1}
                    onChange={() => toggleColumn(c._key)}
                    className="w-full rounded-md px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    {titleText(c) || c._key}
                  </CheckboxField>
                );
              })}
            </div>
          }
        >
          <Button size="small" icon={<Columns3 />}>
            {locale.columns}
          </Button>
        </Popover>
      )}
      {exportable &&
        (formats.length > 1 ? (
          <Popover
            trigger="click"
            placement="bottomRight"
            arrow={false}
            open={exportOpen}
            onOpenChange={setExportOpen}
            content={
              <div className="-mx-2 flex flex-col" role="menu">
                {formats.map((f) => (
                  // the whole row is the click / hover area
                  <button
                    key={f}
                    type="button"
                    role="menuitem"
                    onClick={() => download(f)}
                    className="w-full cursor-pointer rounded-md px-3 py-1.5 text-left text-sm whitespace-nowrap hover:bg-black/5 focus-visible:bg-black/5 focus-visible:outline-none dark:hover:bg-white/10 dark:focus-visible:bg-white/10"
                  >
                    {f === 'xlsx' ? locale.exportFormatXlsx : locale.exportFormatCsv}
                  </button>
                ))}
              </div>
            }
          >
            <Button size="small" icon={<Download />}>
              {locale.exportCsv}
            </Button>
          </Popover>
        ) : (
          <Button size="small" icon={<Download />} onClick={() => download(formats[0])}>
            {locale.exportCsv}
          </Button>
        ))}
      {printable && (
        <Button size="small" icon={<Printer />} onClick={printRows}>
          {locale.print}
        </Button>
      )}
    </div>
  );

  // --- change handlers (onChange signature: pagination, filters, sorter, extra) ---
  const emit = (next) => {
    const p = { current: next.current ?? current, pageSize: next.pageSize ?? pageSize };
    const s = next.sorter !== undefined ? next.sorter : sorter;
    const col = s && cols.find((c) => c._key === s.columnKey);
    onChange?.(p, next.filters ?? filters, s ? { column: col, columnKey: s.columnKey, field: col?.dataIndex, order: s.order } : {});
  };

  const changePage = (page, size) => {
    setInnerPage(page);
    setInnerPageSize(size);
    pagination?.onChange?.(page, size);
    emit({ current: page, pageSize: size });
  };

  const toggleSort = (col) => {
    const order = sorter?.columnKey !== col._key ? 'ascend' : sorter.order === 'ascend' ? 'descend' : null;
    const next = order ? { columnKey: col._key, order } : null;
    setSorter(next);
    emit({ sorter: next });
  };

  // Filtering goes back to page 1; a controlled pagination is told so through its onChange.
  const firstPage = () => {
    setInnerPage(1);
    if (current !== 1) pagination?.onChange?.(1, pageSize);
  };

  const confirmFilter = (col, values) => {
    const next = { ...filters, [col._key]: values };
    setFilters(next);
    firstPage();
    emit({ filters: next, current: 1 });
  };

  const changeRowFilter = (col, value) => {
    setRowFilters((f) => ({ ...f, [col._key]: value }));
    firstPage();
  };

  // --- selection ---
  const isRadio = rowSelection?.type === 'radio';
  const setSelection = (keys) => {
    if (rowSelection?.selectedRowKeys === undefined) setInnerSelected(keys);
    const wanted = new Set(keys);
    const rows = dataSource.filter((r) => wanted.has(getKey(r)));
    rowSelection?.onChange?.(keys, rows);
  };
  const getCheckboxProps = rowSelection?.getCheckboxProps;
  const hasSelection = !!rowSelection;
  const selectableOnPage = useMemo(
    () =>
      hasSelection
        ? pageData
            .map((r) => ({ key: getKey(r), disabled: getCheckboxProps?.(r)?.disabled }))
            .filter((r) => !r.disabled)
            .map((r) => r.key)
        : [],
    // getKey follows rowKey and dataIndex
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageData, hasSelection, getCheckboxProps, rowKey, dataIndex]
  );
  const selectedOnPage = selectableOnPage.filter((k) => selectedSet.has(k)).length;
  const pageKeySet = useMemo(() => new Set(selectableOnPage), [selectableOnPage]);
  const toggleAll = () =>
    setSelection(
      selectedOnPage === selectableOnPage.length
        ? selectedKeys.filter((k) => !pageKeySet.has(k))
        : [...new Set([...selectedKeys, ...selectableOnPage])]
    );
  const toggleRow = (key) =>
    setSelection(isRadio ? [key] : selectedSet.has(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key]);

  // --- expandable rows ---
  const canExpand = !!expandable?.expandedRowRender;
  const showExpandColumn = canExpand && expandable.showExpandColumn !== false;
  const expandedKeys = expandable?.expandedRowKeys ?? innerExpanded;
  const toggleExpand = (record, key) => {
    const expanded = !expandedKeys.includes(key);
    const next = expanded ? [...expandedKeys, key] : expandedKeys.filter((k) => k !== key);
    if (expandable.expandedRowKeys === undefined) setInnerExpanded(next);
    expandable.onExpand?.(expanded, record);
    expandable.onExpandedRowsChange?.(next);
  };

  // --- fixed columns ---
  // One entry per header cell: selection, expand, then the columns. The selection and
  // expand columns stick to the left as soon as any column is fixed left.
  const lead = (rowSelection ? 1 : 0) + (showExpandColumn ? 1 : 0);
  const colFixed = cols.map((c) => (c.fixed === true || c.fixed === 'left' ? 'left' : c.fixed === 'right' ? 'right' : null));
  const leafFixed = [...Array(lead).fill(colFixed.includes('left') ? 'left' : null), ...colFixed];
  const hasFixed = leafFixed.some(Boolean);
  const headRowRef = useRef(null);
  const scrollRef = useRef(null);
  const [widths, setWidths] = useState([]);
  const [ping, setPing] = useState({ left: false, right: false });

  const updatePing = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 0;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setPing((p) => (p.left === left && p.right === right ? p : { left, right }));
  }, []);

  useLayoutEffect(() => {
    if (!hasFixed) return undefined;
    const measure = () => {
      const next = [...(headRowRef.current?.children ?? [])].map((th) => th.getBoundingClientRect().width);
      setWidths((w) => (w.length === next.length && w.every((v, i) => v === next[i]) ? w : next));
      updatePing();
    };
    measure();
    const ro = new ResizeObserver(measure);
    const table = headRowRef.current?.closest('table');
    if (table) ro.observe(table);
    if (scrollRef.current) ro.observe(scrollRef.current);
    return () => ro.disconnect();
  }, [hasFixed, leafFixed.length, updatePing]);

  const lastLeft = leafFixed.lastIndexOf('left');
  const firstRight = leafFixed.indexOf('right');
  const clean = variant === 'clean';
  const headBg = clean ? 'bg-surface dark:bg-surface-dark' : 'bg-page dark:bg-page-dark';
  /** Sticky class + offset for header cell / body cell number i ('head' | 'body'); a body cell that is not sticky gets the row tint. */
  const fixedCell = (i, part) => {
    const side = leafFixed[i];
    if (!side) return part === 'head' ? {} : { className: CELL_TINT };
    let offset = 0;
    if (side === 'left') {
      for (let j = 0; j < i; j++) if (leafFixed[j] === 'left') offset += widths[j] ?? 0;
    } else {
      for (let j = i + 1; j < leafFixed.length; j++) if (leafFixed[j] === 'right') offset += widths[j] ?? 0;
    }
    const shadow = side === 'left' ? i === lastLeft && ping.left && SHADOW_LEFT : i === firstRight && ping.right && SHADOW_RIGHT;
    const bg = part === 'head' ? headBg : FIXED_BODY;
    return { className: cx('sticky z-[1]', bg, shadow), style: { [side]: offset } };
  };
  const selIndex = 0;
  const expIndex = rowSelection ? 1 : 0;

  // --- resizable columns ---
  // The first resize "detaches" the table from its container: every column's current width is locked
  // (`frozen`) and the table becomes exactly as wide as its columns, so changing one column never
  // stretches or squeezes the others. A wider table scrolls sideways. Widths last until a remount.
  const [resized, setResized] = useState({});
  const [frozen, setFrozen] = useState(null); // { [column key]: width when the table was detached }
  const fit = typeof resizable === 'object' && !!resizable?.fit;
  const canResize = (c) => c.resizable ?? !!resizable;
  const widthOf = (c) => resized[c._key] ?? (fit ? undefined : frozen?.[c._key]) ?? c.width;
  const freeze = () => {
    if (frozen || fit) return;
    const cells = [...(headRowRef.current?.children ?? [])].slice(lead);
    setFrozen(Object.fromEntries(cols.map((c, i) => [c._key, Math.round(cells[i]?.getBoundingClientRect().width ?? 0)])));
  };
  const leadWidth = (rowSelection ? 48 : 0) + (showExpandColumn ? (expandable.columnWidth ?? 48) : 0);
  const detachedWidth = frozen && !fit ? leadWidth + cols.reduce((sum, c) => sum + Number(widthOf(c) || 0), 0) : null;
  const setColumnWidth = (c, w, done) => {
    const width = Math.max(c.minWidth ?? MIN_COLUMN_WIDTH, Math.round(w));
    setResized((r) => (r[c._key] === width ? r : { ...r, [c._key]: width }));
    if (done) onColumnResize?.(c, width);
    return width;
  };
  const startResize = (e, c) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selection while dragging
    freeze();
    const handle = e.currentTarget;
    const startX = e.clientX;
    const startW = handle.parentElement.getBoundingClientRect().width;
    let last = startW;
    handle.setPointerCapture?.(e.pointerId);
    const root = document.documentElement;
    const prevCursor = root.style.cursor;
    root.style.cursor = 'col-resize';
    const move = (ev) => (last = setColumnWidth(c, startW + ev.clientX - startX));
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      root.style.cursor = prevCursor;
      if (last !== startW) onColumnResize?.(c, last);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  };
  const resizeKeys = (e, c) => {
    const step = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
    if (!step) return;
    e.preventDefault();
    freeze();
    setColumnWidth(c, e.currentTarget.parentElement.getBoundingClientRect().width + step, true);
  };
  /** Back to the width the column had before any resizing (the other columns stay as they are). */
  const resetWidth = (c) =>
    setResized((r) => {
      const { [c._key]: _drop, ...rest } = r;
      return rest;
    });

  // --- rendering ---
  const pad = SIZES[size] ?? SIZES.large;
  const cellBorder = cx('border-b border-line dark:border-line-dark', bordered && 'border-r last:border-r-0');
  const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' };
  const colCount = cols.length + (rowSelection ? 1 : 0) + (showExpandColumn ? 1 : 0);
  const tableMinWidth = scroll?.x === true ? 'max-content' : scroll?.x;

  // --- body items: one per <tr> (group header, row, expanded content, group subtotal) ---
  const rowExpandable = expandable?.rowExpandable;
  const items = useMemo(() => {
    const items = [];
    for (const entry of displayRows) {
      if (entry.group) {
        items.push({ type: entry.group, key: entry.key, vkey: `${entry.group}:${String(entry.key)}` });
        continue;
      }
      const key = getKey(entry.record);
      items.push({ type: 'row', record: entry.record, index: entry.index, key, vkey: `row:${String(key)}` });
      if (canExpand && (rowExpandable?.(entry.record) ?? true) && expandedKeys.includes(key)) {
        items.push({ type: 'expanded', record: entry.record, index: entry.index, key, vkey: `exp:${String(key)}` });
      }
    }
    return items;
    // getKey follows rowKey and dataIndex
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayRows, canExpand, expandedKeys, rowExpandable, rowKey, dataIndex]);

  // --- virtual scrolling: render the rows in view; each row's height is measured once shown ---
  const virtualOpt = virtual ? (typeof virtual === 'object' ? virtual : {}) : null;
  const isVirtual = !!virtualOpt;
  const scrollY = scroll?.y ?? (virtualOpt ? 480 : undefined);
  const theadRef = useRef(null);
  const heights = useRef(new Map()); // vkey -> measured px
  const guessRef = useRef(0); // height assumed for rows not measured yet
  const [measured, setMeasured] = useState(0); // bumps when a measurement changes
  const [view, setView] = useState({ top: 0, height: typeof scrollY === 'number' ? scrollY : 480, head: 0 });
  const headerRows = filterRow ? 2 : 1;
  const fallback = virtualOpt?.rowHeight ?? ROW_ESTIMATE[size] ?? 47;
  const offsets = useMemo(() => {
    if (!virtualOpt) return null;
    const guess = virtualOpt.rowHeight ?? averageHeight(heights.current, fallback);
    guessRef.current = guess;
    return buildOffsets(items.map((it) => heights.current.get(it.vkey) ?? guess));
    // items is rebuilt every render; its contents follow these inputs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVirtual, items, measured, fallback]);
  const range = virtualOpt
    ? visibleRange(offsets, view.top - view.head, view.height - view.head, virtualOpt.overscan ?? 8)
    : { start: 0, end: items.length, top: 0, bottom: 0 };

  const frame = useRef(0);
  const readView = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const next = { top: el.scrollTop, height: el.clientHeight, head: theadRef.current?.offsetHeight ?? 0 };
    setView((v) => (v.top === next.top && v.height === next.height && v.head === next.head ? v : next));
  }, [setView]);
  const onScroll = () => {
    if (hasFixed) updatePing();
    if (!virtualOpt) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(readView);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    if (!isVirtual) return undefined;
    readView();
    const ro = new ResizeObserver(readView);
    if (scrollRef.current) ro.observe(scrollRef.current);
    return () => ro.disconnect();
  }, [isVirtual, readView]);
  // measure the rows just rendered; a changed height re-lays out the window
  useLayoutEffect(() => {
    if (!isVirtual) return;
    const body = theadRef.current?.parentElement?.querySelector('tbody');
    if (!body) return;
    let changed = false;
    for (const tr of body.children) {
      const k = tr.dataset.vkey;
      if (!k) continue;
      const h = tr.offsetHeight;
      if (!h) continue;
      // re-lay out only when a row is not as tall as the window assumed (same-height rows never do)
      // (1px either way is rounding / late font metrics, not worth a new layout)
      if (Math.abs(h - (heights.current.get(k) ?? guessRef.current)) > 1) changed = true;
      heights.current.set(k, h);
    }
    if (changed) setMeasured((m) => m + 1);
  }, [isVirtual, range.start, range.end, items.length, measured, size, cols.length]);
  // a new data source starts the cache over (keys may point at other rows now)
  useEffect(() => {
    heights.current.clear();
  }, [dataSource]);

  // Part classes / styles may arrive as new objects on every render (inline literals, a ConfigProvider
  // preset merged under the props): their content, not their identity, decides when rows re-render.
  const partsKey = classNames || styles ? JSON.stringify([classNames, styles]) : '';

  // Rows already on screen skip re-rendering while only the scroll position changes: this object
  // changes whenever anything a row shows could have changed (props from the parent, table state).
  const rowVersion = useMemo(
    () => ({}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dataSource, columns, rowSelection, onRow, rowClassName, expandable, size, bordered, striped, variant, locale, widths, ping, resized, frozen, hiddenKeys, selectedKeys, expandedKeys, collapsedGroups, groupBy, groupRender, rowKey, current, pageSize, items, partsKey]
  );

  // --- per-part classes, worked out once per render (not per row / cell) ---
  const cellBase = cx(cellBorder, pad);
  /** Body cell class + style of every column: the column's place (align, fixed side) never changes per row. */
  const bodyCells = cols.map((c, ci) => {
    const fx = fixedCell(lead + ci, 'body');
    const base = cx(
      cellBase,
      alignClass[c.align ?? 'left'],
      // locked widths: content that cannot wrap is clipped instead of spilling over
      c.ellipsis ? 'max-w-0 truncate' : detachedWidth && 'overflow-hidden break-words',
      fx.className
    );
    const cls = slot.cls('cell', base);
    return { className: c.className ? tw(cls, c.className) : cls, style: slot.sty('cell', fx.style) };
  });
  /** Selection / expand cell (header or body): the cell part, then its own part on top. */
  const leadCell = (part, index, where, base) => {
    const fx = fixedCell(index, where);
    const cellPart = where === 'head' ? 'header-cell' : 'cell';
    return {
      'data-slot': `table-${part}`,
      className: tw(cx(base, fx.className), classNames?.[cellPart], classNames?.[part]) || undefined,
      style: styles?.[cellPart] || styles?.[part] ? { ...fx.style, ...styles?.[cellPart], ...styles?.[part] } : fx.style,
    };
  };
  const selBody = rowSelection ? leadCell('selection', selIndex, 'body', cx(cellBase, 'text-center')) : null;
  const expBody = showExpandColumn ? leadCell('expand', expIndex, 'body', cx(cellBase, 'text-center')) : null;
  const rowStyle = styles?.row;
  const rowCls = {}; // state classes (selected / stripe / clickable) -> merged with classNames.row
  const rowClassOf = (selected, stripe, clickable) => {
    const k = `${+selected}${+stripe}${+clickable}`;
    return (rowCls[k] ??= slot.cls(
      'row',
      cx(
        'group/row',
        // one base value of --row-ov per row (two would compete in the stylesheet), hover on top
        selected ? ROW_SELECTED : cx(stripe ? ROW_STRIPE : ROW_BASE, ROW_HOVER),
        clickable && 'cursor-pointer'
      )
    ));
  };

  /** One body row (<tr>) of any kind. n = position among all body items (for aria-rowindex). */
  const renderItem = (item, n) => {
    const rowIndex = virtualOpt ? headerRows + n + 1 : undefined;
    if (item.type === 'head') {
      const rows = groupMap.get(item.key) ?? [];
      const collapsed = collapsedGroups.includes(item.key);
      return (
        <tr key={item.vkey} data-vkey={item.vkey} aria-rowindex={rowIndex} {...slot('group-row', 'bg-page/70 dark:bg-white/[0.03]')}>
          <td colSpan={colCount} className={cx('border-b border-line dark:border-line-dark', pad)}>
            <button
              type="button"
              aria-expanded={!collapsed}
              aria-label={`${collapsed ? locale.expandGroup : locale.collapseGroup}: ${String(item.key ?? '')}`}
              onClick={() => toggleGroup(item.key)}
              className="inline-flex cursor-pointer items-center gap-2 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <ChevronDown className={cx('size-4 text-ink/65 transition-transform dark:text-ink-dark/65', collapsed && '-rotate-90')} />
              {groupRender ? groupRender(item.key, rows) : String(item.key ?? '-')}
              <span className="rounded-full bg-black/5 px-2 text-xs font-medium text-ink/65 dark:bg-white/10 dark:text-ink-dark/75">{rows.length}</span>
            </button>
          </td>
        </tr>
      );
    }
    if (item.type === 'total') {
      // subtotal row: aggregates of the whole group, the label in the first column without one
      const rows = groupMap.get(item.key) ?? [];
      const labelAt = cols.findIndex((c) => !c.aggregate);
      return (
        <tr key={item.vkey} data-vkey={item.vkey} aria-rowindex={rowIndex} {...slot('subtotal-row', 'bg-page/40 font-semibold dark:bg-white/[0.02]')}>
          {lead > 0 && <td colSpan={lead} className={cx(cellBorder, pad)} />}
          {cols.map((c, ci) => (
            <td key={c._key} className={cx(cellBorder, pad, alignClass[c.align ?? 'left'], 'tabular-nums')}>
              {c.aggregate ? formatAggregate(c, aggregate(rows, c), rows) : ci === labelAt ? locale.subtotal : null}
            </td>
          ))}
        </tr>
      );
    }
    const { record, index: i, key } = item;
    if (item.type === 'expanded') {
      return (
        <tr key={item.vkey} data-vkey={item.vkey} aria-rowindex={rowIndex} {...slot('expanded-row')}>
          <td colSpan={colCount} {...slot('expanded-cell', cx(cellBase, 'bg-page/60 dark:bg-page-dark/60'))}>
            {expandable.expandedRowRender(record, i, 0, true)}
          </td>
        </tr>
      );
    }
    const selected = selectedSet.has(key);
    const rowProps = onRow?.(record, i) ?? {};
    const checkboxProps = rowSelection?.getCheckboxProps?.(record) ?? {};
    const expandableRow = canExpand && (expandable.rowExpandable?.(record) ?? true);
    const expanded = expandableRow && expandedKeys.includes(key);
    const byClick = expandableRow && expandable.expandRowByClick;
    const stripe = striped && i % 2 === 1;
    const rowClass = typeof rowClassName === 'function' ? rowClassName(record, i) : rowClassName;
    return (
      <tr
        key={item.vkey}
        data-vkey={item.vkey}
        aria-rowindex={rowIndex}
        data-slot="table-row"
        {...rowProps}
        onClick={
          byClick
            ? (e) => {
                rowProps.onClick?.(e);
                toggleExpand(record, key);
              }
            : rowProps.onClick
        }
        aria-selected={rowSelection ? selected : undefined}
        className={cx(rowClassOf(selected, stripe, !!(rowProps.onClick || byClick)), rowClass, rowProps.className)}
        style={rowStyle && rowProps.style ? { ...rowStyle, ...rowProps.style } : (rowProps.style ?? rowStyle)}
      >
        {rowSelection && (
          <td {...selBody}>
            <Checkbox
              type={isRadio ? 'radio' : 'checkbox'}
              aria-label={locale.selectRow}
              checked={selected}
              disabled={checkboxProps.disabled}
              onClick={(e) => e.stopPropagation()}
              onChange={() => toggleRow(key)}
            />
          </td>
        )}
        {showExpandColumn && (
          <td {...expBody}>
            {expandableRow && (
              <ExpandIcon
                expanded={expanded}
                label={expanded ? locale.collapse : locale.expand}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpand(record, key);
                }}
              />
            )}
          </td>
        )}
        {cols.map((c, ci) => {
          const own = c.onCell?.(record, i);
          // colSpan / rowSpan 0: another cell spans over this one
          if (own && (own.colSpan === 0 || own.rowSpan === 0)) return null;
          const bc = bodyCells[ci];
          const value = getValue(record, c.dataIndex);
          const content = c.render ? c.render(value, record, i) : value;
          return (
            <td
              key={c._key}
              title={c.ellipsis && typeof content !== 'object' ? String(content ?? '') : undefined}
              data-slot="table-cell"
              {...own}
              className={own?.className ? tw(bc.className, own.className) : bc.className}
              style={own?.style ? { ...bc.style, ...own.style } : bc.style}
            >
              {content}
            </td>
          );
        })}
      </tr>
    );
  };

  const sorterSlot = slot('sorter', 'inline-flex cursor-pointer items-center gap-1.5 [text-transform:inherit] hover:text-primary dark:hover:text-primary-light');

  return (
    // isolate: the sticky header, fixed columns and loading overlay (z-10..20) stay below a sticky page header
    <div {...rest} {...slot('root', 'isolate text-sm text-ink dark:text-ink-dark')}>
      {(title || hasToolbar) && (
        <div {...slot('title', cx('flex flex-wrap items-center gap-2', bordered ? 'rounded-t-md border border-b-0 border-line px-3 py-2 dark:border-line-dark' : 'mb-2'))}>
          {title?.(pageData)}
          {toolbar}
        </div>
      )}

      <div
        {...slot(
          'container',
          cx(
            'relative overflow-hidden bg-surface dark:bg-surface-dark',
            bordered ? 'border border-line dark:border-line-dark' : 'rounded-md',
            bordered && !title && !hasToolbar && 'rounded-t-md',
            bordered && !footer && 'rounded-b-md'
          )
        )}
      >
        <div
          ref={scrollRef}
          onScroll={hasFixed || virtualOpt ? onScroll : undefined}
          {...slot('scroll', 'overflow-auto', scrollY ? { maxHeight: scrollY } : undefined)}
        >
          <table
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledby}
            aria-rowcount={virtualOpt ? items.length + headerRows : undefined}
            {...slot(
              'table',
              cx('border-separate border-spacing-0', !detachedWidth && 'w-full'),
              detachedWidth
                ? { width: detachedWidth, tableLayout: 'fixed' }
                : tableMinWidth
                  ? { minWidth: tableMinWidth }
                  : undefined
            )}
          >
            <colgroup>
              {rowSelection && <col style={{ width: 48 }} />}
              {showExpandColumn && <col style={{ width: expandable.columnWidth ?? 48 }} />}
              {cols.map((c) => (
                <col key={c._key} style={widthOf(c) ? { width: widthOf(c) } : undefined} />
              ))}
            </colgroup>
            <thead ref={theadRef} {...slot('thead', cx('sticky top-0 z-10', headBg))}>
              <tr ref={headRowRef} {...mergeOwn(slot('header-row'), onHeaderRow?.(cols, 0))}>
                {rowSelection && (
                  <th {...leadCell('selection', selIndex, 'head', cx(cellBase, 'text-center'))}>
                    {!isRadio && (
                      <Checkbox
                        aria-label={locale.selectAll}
                        checked={selectableOnPage.length > 0 && selectedOnPage === selectableOnPage.length}
                        indeterminate={selectedOnPage > 0 && selectedOnPage < selectableOnPage.length}
                        onChange={toggleAll}
                      />
                    )}
                  </th>
                )}
                {showExpandColumn && (
                  <th {...leadCell('expand', expIndex, 'head', cx(cellBase, 'text-center'))}>
                    {expandable.columnTitle}
                  </th>
                )}
                {cols.map((c, ci) => {
                  const fx = fixedCell(lead + ci, 'head');
                  const order = sorter?.columnKey === c._key ? sorter.order : null;
                  const align = alignClass[c.align ?? 'left'];
                  const th = slot(
                    'header-cell',
                    cx(
                      cellBase,
                      align,
                      'font-semibold whitespace-nowrap',
                      'text-xs tracking-wide text-ink/65 uppercase shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)] dark:text-ink-dark/65 dark:shadow-[inset_0_-1px_0_rgb(255_255_255/0.15)]',
                      detachedWidth && 'overflow-hidden',
                      // the resize handle is positioned against the cell; a fixed cell is already sticky
                      fx.className ?? (canResize(c) && 'relative')
                    ),
                    fx.style
                  );
                  if (c.className) th.className = tw(th.className, c.className);
                  return (
                    <th
                      key={c._key}
                      aria-sort={order ? (order === 'ascend' ? 'ascending' : 'descending') : undefined}
                      {...mergeOwn(th, c.onHeaderCell?.(c))}
                    >
                      <div className={cx('flex items-center', c.align === 'right' ? 'justify-end' : c.align === 'center' && 'justify-center')}>
                        {c.sorter ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(c)}
                            {...sorterSlot}
                          >
                            {c.title}
                            <span className="flex flex-col text-ink/65 dark:text-ink-dark/65" aria-hidden="true">
                              <ChevronUp className={cx('-mb-1 size-3', order === 'ascend' && 'text-primary dark:text-primary-light')} strokeWidth={3} />
                              <ChevronDown className={cx('size-3', order === 'descend' && 'text-primary dark:text-primary-light')} strokeWidth={3} />
                            </span>
                          </button>
                        ) : (
                          c.title
                        )}
                        {c.filters?.length > 0 && (
                          <FilterDropdown
                            column={c}
                            value={filters[c._key] ?? []}
                            onConfirm={(values) => confirmFilter(c, values)}
                            locale={locale}
                            slot={slot}
                          />
                        )}
                      </div>
                      {canResize(c) && (
                        <span
                          role="separator"
                          aria-orientation="vertical"
                          aria-label={`${locale.resizeColumn} ${typeof c.title === 'string' ? c.title : ''}`.trim()}
                          aria-valuenow={widthOf(c) ? Math.round(widthOf(c)) : undefined}
                          tabIndex={0}
                          title={locale.resizeColumn}
                          onPointerDown={(e) => startResize(e, c)}
                          onKeyDown={(e) => resizeKeys(e, c)}
                          onDoubleClick={() => resetWidth(c)}
                          onClick={(e) => e.stopPropagation()}
                          className={cx(
                            'absolute inset-y-0 right-0 z-[2] w-2 cursor-col-resize touch-none outline-none',
                            // the column line itself marks the edge; while hovered / focused a primary line
                            // is drawn over it to show it can be dragged
                            "after:absolute after:inset-y-0 after:-right-px after:w-0.5 after:bg-primary after:opacity-0 after:content-[''] hover:after:opacity-100 focus-visible:after:opacity-100"
                          )}
                        />
                      )}
                    </th>
                  );
                })}
              </tr>
              {filterRow && (
                <tr {...mergeOwn(slot('filter-row'), onHeaderRow?.(cols, 1))}>
                  {rowSelection && <th {...slot('filter-cell', cx(cellBorder, 'px-2 py-1.5', fixedCell(selIndex, 'head').className), fixedCell(selIndex, 'head').style)} />}
                  {showExpandColumn && <th {...slot('filter-cell', cx(cellBorder, 'px-2 py-1.5', fixedCell(expIndex, 'head').className), fixedCell(expIndex, 'head').style)} />}
                  {cols.map((c, ci) => (
                    <th
                      key={c._key}
                      {...slot('filter-cell', cx(cellBorder, 'px-2 py-1.5 text-left font-normal', fixedCell(lead + ci, 'head').className), fixedCell(lead + ci, 'head').style)}
                    >
                      {c.dataIndex !== undefined && c.filterType !== false && (
                        <FilterCell
                          label={titleText(c) || c._key}
                          type={c.filterType ?? 'text'}
                          filter={rowFilters[c._key]}
                          onChange={(v) => changeRowFilter(c, v)}
                          locale={locale}
                        />
                      )}
                    </th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody {...slot('tbody', cx(bordered && !summary && '[&>tr:last-child>td]:border-b-0'))}>
              {pageData.length === 0 ? (
                <tr>
                  <td colSpan={colCount} {...slot('empty', 'border-b border-line px-4 py-6 dark:border-line-dark')}>
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={locale.emptyText} />
                  </td>
                </tr>
              ) : virtualOpt ? (
                <>
                  {range.top > 0 && <Spacer height={range.top} colSpan={colCount} />}
                  {items.slice(range.start, range.end).map((item, k) => (
                    <VirtualRow key={item.vkey} item={item} n={range.start + k} version={rowVersion} render={renderItem} />
                  ))}
                  {range.bottom > 0 && <Spacer height={range.bottom} colSpan={colCount} />}
                </>
              ) : (
                items.map((item, k) => renderItem(item, k))
              )}
            </tbody>
            {summary && (
              <tfoot {...slot('summary')}>
                <SummaryContext.Provider value={{ pad, cellBorder, fixed: false }}>{summary(pageData)}</SummaryContext.Provider>
              </tfoot>
            )}
          </table>
        </div>

        {loading && (
          <div {...slot('loading', 'absolute inset-0 z-20 flex items-center justify-center bg-surface/60 dark:bg-surface-dark/60')}>
            <Spin />
          </div>
        )}
      </div>

      {footer && (
        <div {...slot('footer', cx('bg-page px-4 py-3 dark:bg-page-dark', bordered ? 'rounded-b-md border border-t-0 border-line dark:border-line-dark' : 'mt-0'))}>
          {footer(pageData)}
        </div>
      )}

      {pagination && (
        // Any Pagination prop works here (showQuickJumper, simple, size, align...); paging state stays in the Table.
        <Pagination
          {...pagination}
          current={current}
          pageSize={pageSize}
          total={total}
          onChange={changePage}
          locale={{ itemsPerPage: locale.itemsPerPage, prevPage: locale.prevPage, nextPage: locale.nextPage, ...pagination.locale }}
          className={tw(slot.cls('pagination', 'py-3'), pagination.className)}
          style={slot.sty('pagination', pagination.style)}
        />
      )}
    </div>
  );
}

Table.Summary = Summary;
