/*
 * <eui-table>: the Table component as a custom element.
 *   <eui-table row-key="no" columns='[{"title":"Number","dataIndex":"no","sorter":true},
 *     {"title":"Vendor","dataIndex":"vendor","filters":[{"text":"PT Alfa Jaya","value":"PT Alfa Jaya"}]},
 *     {"title":"Amount","dataIndex":"amount","align":"right"}]'
 *     data-source='[{"no":"PO-001","vendor":"PT Alfa Jaya","amount":3000}]'></eui-table>
 * Sorting, filtering and paging happen on the client, like in React.
 *
 * Props (same names as React): dataSource, columns, rowKey, pagination (object or false), rowSelection,
 * loading, size, bordered, striped, variant, scroll (attribute; property scrollConfig, because
 * element.scroll() is a DOM method: { x, y }, y caps the height, the header stays
 * on top), locale, rowClassName, onRow, footer, title, aria-label / aria-labelledby (for the <table>).
 * Data props are JSON attributes and properties. Functions (column.render / sorter / onFilter /
 * onCell, rowKey, rowClassName, onRow, rowSelection.getCheckboxProps, pagination.showTotal, footer)
 * can only be given as JS properties: from a JSON attribute a column shows its plain value.
 * Column: title, dataIndex, key, width, align, fixed ('left' | 'right' | true), sorter (true or a
 * compare function), defaultSortOrder, filters ([{ text, value }]) + onFilter, defaultFilteredValue,
 * ellipsis, className, hidden, render(value, record, index) -> Node | string, onCell(record, index).
 *
 * Content: slot="title" (above the table; or the title attribute as text), slot="footer" (below it;
 * or the footer attribute / a footer(pageData) property).
 *
 * Events (CustomEvent, detail = the React callback's arguments):
 *   change            { pagination: { current, pageSize }, filters, sorter: { column, columnKey, field, order } | {} }
 *                     after a page change, a sort or a confirmed filter (React onChange)
 *   selection-change  { selectedRowKeys, selectedRows } (React rowSelection.onChange); with
 *                     rowSelection.selectedRowKeys set, the app keeps the selection (controlled)
 *   row-click         { record, index, event } (React onRow onClick)
 *
 * Parts (data-slot "table-<part>", classNames / styles keys): root, title, container, scroll, table,
 * thead, header-row, header-cell, sorter, filter, tbody, row, cell, selection, empty, footer, loading,
 * pagination (the pager <nav> keeps data-slot="pagination" as in React; pagination.classNames reaches
 * its own parts: prev, next, item, item-active,
 * jump, total, page-of).
 *
 * Not in this element yet (React only): expandable rows, summary, virtual scrolling, groupBy, filterRow,
 * resizable columns, column chooser, export, print, onHeaderRow / onHeaderCell, the pager's size changer,
 * quick jumper and simple mode.
 */
import {
  TABLE_PARTS,
  tableBodyCellClass,
  tableBodyClass,
  tableClass,
  tableContainerClass,
  tableFilterButtonClass,
  tableFilterIconClass,
  tableFixedCellLook,
  tableFooterClass,
  tableHeadClass,
  tableHeaderCellClass,
  tableHeaderContentClass,
  tableLeadCellClass,
  tableLook,
  tableRowClass,
  tableSortIconClass,
  tableTitleClass,
} from '@klaveriuzent/essential-ui-core/recipes/table.js';
import { PAGINATION_PARTS, paginationLook, paginationRootClass } from '@klaveriuzent/essential-ui-core/recipes/pagination.js';
import { CHOICE_PARTS, choiceInputClass } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import { columnKey, defaultCompare, getValue } from '@klaveriuzent/essential-ui-core/Table/tableUtils.js';
import { pageItems } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';
import { slots } from '@klaveriuzent/essential-ui-core/slots.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { escapeLayer, inNestedPopup } from '@klaveriuzent/essential-ui-core/overlay.js';
import { getFocusable, moveFocus, trapTab } from '@klaveriuzent/essential-ui-core/focus.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronUp, Filter, Inbox, Minus } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.ts';
import type { ComponentTextsMap, ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { Child, IconShapes } from './dom.ts';
import type { EuiOwned } from './config.ts';

// A row of dataSource is any value the app gives (usually its own record type), so rows are typed
// `unknown` here. The callbacks that take a row are written as methods ({ fn(...): R }['fn']): their
// parameters are then checked loosely, and a callback typed for the app's row type, (r: Order) => ...,
// is accepted.

/** A table column. */
export interface TableColumn {
  /** text, or a Node (property) */
  title?: unknown;
  /** field name, or a path */
  dataIndex?: string | number | (string | number)[];
  key?: string;
  width?: number | string;
  align?: 'left' | 'center' | 'right';
  fixed?: boolean | 'left' | 'right';
  sorter?: boolean | { sorter(a: unknown, b: unknown): number }['sorter'];
  defaultSortOrder?: 'ascend' | 'descend';
  filters?: { text: string; value: unknown }[];
  onFilter?: { onFilter(value: unknown, record: unknown): boolean }['onFilter'];
  defaultFilteredValue?: unknown[];
  ellipsis?: boolean;
  className?: string;
  hidden?: boolean;
  render?: { render(value: unknown, record: unknown, index: number): Node | string | number | null | undefined }['render'];
  onCell?: { onCell(record: unknown, index: number): TableCellProps | undefined }['onCell'];
}

/** What column.onCell returns for one cell. */
export interface TableCellProps {
  className?: string;
  style?: Record<string, string | number>;
  /** 0 hides the cell (another one spans over it) */
  colSpan?: number;
  rowSpan?: number;
}

/** The pager settings (the `pagination` prop, or false for no pager). */
export interface TablePagination {
  current?: number;
  defaultCurrent?: number;
  pageSize?: number;
  defaultPageSize?: number;
  showTotal?: (total: number, range: [number, number]) => string | Node;
  variant?: 'outlined' | 'pills' | 'minimal';
  size?: 'default' | 'small';
  align?: 'start' | 'center' | 'end';
  hideOnSinglePage?: boolean;
  disabled?: boolean;
  className?: string;
  style?: Record<string, string | number>;
  classNames?: Record<string, string>;
  styles?: Record<string, Record<string, string | number>>;
  locale?: Partial<ComponentTextsMap['Pagination']>;
  onChange?: (page: number, pageSize: number) => void;
}

/** Row selection settings (the `rowSelection` prop). */
export interface TableRowSelection {
  type?: 'checkbox' | 'radio';
  /** set: the app keeps the selection (controlled) */
  selectedRowKeys?: (string | number)[];
  defaultSelectedRowKeys?: (string | number)[];
  getCheckboxProps?: { getCheckboxProps(record: unknown): { disabled?: boolean } | undefined }['getCheckboxProps'];
  onChange?: { onChange(keys: (string | number)[], rows: unknown[]): void }['onChange'];
}

/** What onRow returns for one row. */
export interface TableRowProps {
  className?: string;
  style?: Record<string, string | number>;
  onClick?: (e: MouseEvent) => void;
  onDoubleClick?: (e: MouseEvent) => void;
}

/** The `rowKey` prop: a field name, or a function of the row. */
export type TableRowKey = string | { rowKey(record: unknown): string | number }['rowKey'];
/** The `rowClassName` prop: a class for every row, or a function of the row. */
export type TableRowClassName = string | { rowClassName(record: unknown, index: number): string }['rowClassName'];
/** The `onRow` prop: props for a row (class, style, click handlers). */
export type TableOnRow = { onRow(record: unknown, index: number): TableRowProps | undefined }['onRow'];
/** The `footer` prop: text, or a function of the rows on the page. */
export type TableFooter = string | { footer(pageData: unknown[]): Node | string }['footer'];
/** The `locale` prop: the texts of the table. */
export type TableLocale = Partial<ComponentTextsMap['Table']>;

export interface TableSorterInfo {
  column?: TableColumn;
  columnKey?: string;
  field?: TableColumn['dataIndex'];
  order?: 'ascend' | 'descend';
}
export interface TableChangeDetail {
  pagination: { current: number; pageSize: number };
  filters: Record<string, unknown[]>;
  sorter: TableSorterInfo;
}
export interface TableSelectionDetail {
  selectedRowKeys: (string | number)[];
  selectedRows: unknown[];
}
export interface TableRowClickDetail {
  record: unknown;
  index: number;
  event: MouseEvent;
}

/** A column as the element works with it: with its key. */
type ViewColumn = TableColumn & { _key: string };
/** The sort state. */
type SortState = { columnKey: string; order: 'ascend' | 'descend' };
/** A control rebuilt on each render, with the key that finds it again for focus. */
type Keyed = Element & { _euiKey?: string };
/** The open filter popup. */
interface FilterPopup {
  el: HTMLElement;
  colKey: string;
  draft: unknown[];
  cleanup: () => void;
  button: HTMLElement;
}
/** What the last render worked out (read by the actions). */
interface TableView {
  cols: ViewColumn[];
  rows: unknown[];
  pageData: unknown[];
  current: number;
  pageSize: number;
  getKey: (record: unknown) => string | number;
  data: unknown[];
  pagination: TablePagination | null;
}
/** Options of _choice(). */
interface ChoiceOptions {
  label: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  key: string;
  onChange: () => void;
}
/** Options of _renderPager(). */
interface PagerOptions {
  current: number;
  pageSize: number;
  total: number;
  pageCount: number;
  texts: ComponentTextsMap['Table'];
  rootCls: string;
  rootStyle: Record<string, string | number> | undefined;
}

const ROW_ESTIMATE_CELL = 48; // width of the selection column, as in React

/** Text or nodes as children. */
const content = (v: unknown): (Node | string)[] => (v === null || v === undefined || v === false ? [] : Array.isArray(v) ? v.flatMap(content) : [v instanceof Node ? v : String(v)]);

export class EuiTable extends EuiElement {
  static override part = 'table';
  static override preset = 'Table';
  static override events = {
    change: "import('./table.js').TableChangeDetail",
    'selection-change': "import('./table.js').TableSelectionDetail",
    'row-click': "import('./table.js').TableRowClickDetail",
  } satisfies EventDefs;
  static override props = {
    dataSource: { type: 'json', attribute: 'data-source', default: [], tsType: 'unknown[]' },
    columns: { type: 'json', default: [], tsType: "import('./table.js').TableColumn[]" },
    rowKey: { type: 'string', attribute: 'row-key', default: 'key', tsType: "import('./table.js').TableRowKey" },
    pagination: { type: 'json', tsType: "false | import('./table.js').TablePagination" },
    rowSelection: { type: 'json', attribute: 'row-selection', tsType: "import('./table.js').TableRowSelection" },
    loading: { type: 'boolean', default: false },
    size: { type: 'string', default: 'large', tsType: "'large' | 'middle' | 'small'" },
    bordered: { type: 'boolean', default: false },
    striped: { type: 'boolean', default: false },
    variant: { type: 'string', default: 'filled', tsType: "'filled' | 'clean'" },
    scrollConfig: { type: 'json', attribute: 'scroll', tsType: '{ x?: number | string | true; y?: number | string }' },
    locale: { type: 'json', tsType: "import('./table.js').TableLocale" },
    rowClassName: { type: 'string', attribute: 'row-class-name', tsType: "import('./table.js').TableRowClassName" },
    onRow: { type: 'json', attribute: false, tsType: "import('./table.js').TableOnRow" },
    footer: { type: 'string', tsType: "import('./table.js').TableFooter" },
    title: { type: 'string', consume: true },
    label: { type: 'string', attribute: 'aria-label' },
    labelledby: { type: 'string', attribute: 'aria-labelledby' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts). title is an HTMLElement member: not declared.
  declare dataSource: unknown[];
  declare columns: TableColumn[];
  declare rowKey: TableRowKey;
  declare pagination: false | TablePagination | undefined;
  declare rowSelection: TableRowSelection | undefined;
  declare loading: boolean;
  declare size: 'large' | 'middle' | 'small';
  declare bordered: boolean;
  declare striped: boolean;
  declare variant: 'filled' | 'clean';
  declare scrollConfig: { x?: number | string | true; y?: number | string } | undefined;
  declare locale: TableLocale | undefined;
  declare rowClassName: TableRowClassName | undefined;
  declare onRow: TableOnRow | undefined;
  declare footer: TableFooter | undefined;
  declare label: string | undefined;
  declare labelledby: string | undefined;

  // Internal state (`declare`: set in the constructor or on the first render)
  declare _sorter: SortState | null;
  /** chosen filter values per column key */
  declare _filters: Record<string, unknown[]>;
  /** the columns the sorter / filters were seeded from */
  declare _seeded: TableColumn[] | null;
  declare _page: number | null;
  /** the selection while rowSelection.selectedRowKeys is not set */
  declare _selected: (string | number)[] | null;
  /** measured widths of the header cells (fixed columns) */
  declare _widths: number[];
  /** the edge shadows of fixed columns */
  declare _ping: { left: boolean; right: boolean };
  declare _popup: FilterPopup | null;
  /** the user sorted or filtered: new columns do not reseed */
  declare _touched: boolean | undefined;
  declare _ro: ResizeObserver | null | undefined;
  /** row -> index in dataSource (the key of a row without a rowKey field), for this data */
  declare _indexFor: unknown[] | undefined;
  declare _index: Map<unknown, number> | undefined;
  declare _view: TableView | undefined;
  // made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _titleEl: HTMLDivElement;
  declare _titleText: Text | null | undefined;
  declare _container: HTMLDivElement;
  declare _scroll: HTMLDivElement;
  declare _table: HTMLTableElement;
  declare _colgroup: HTMLTableColElement;
  declare _thead: HTMLTableSectionElement;
  declare _headRow: HTMLTableRowElement;
  declare _tbody: HTMLTableSectionElement;
  declare _loading: HTMLDivElement;
  declare _footerEl: HTMLDivElement;
  /** footer nodes made from the footer prop */
  declare _footerOwn: Node[] | undefined;
  declare _nav: HTMLElement;

  constructor() {
    super();
    this._sorter = null;
    this._filters = {};
    this._seeded = null;
    this._page = null;
    this._selected = null;
    this._widths = [];
    this._ping = { left: false, right: false };
    this._popup = null;
  }

  override disconnected(): void {
    this._closePopup(false);
    this._ro?.disconnect();
    this._ro = null;
  }

  // ---------- state helpers

  _cols(p: ElementProps<typeof EuiTable>): ViewColumn[] {
    return (Array.isArray(p.columns) ? p.columns : []).map((c, i) => ({ ...c, _key: columnKey(c, i) })).filter((c) => !c.hidden);
  }

  /** Seeds the sorter / filters from defaultSortOrder / defaultFilteredValue when new columns arrive. */
  _seed(p: ElementProps<typeof EuiTable>, cols: ViewColumn[]): void {
    if (this._seeded === p.columns) return;
    const first = this._seeded === null;
    this._seeded = p.columns;
    if (!first && this._touched) return;
    const c = cols.find((col): col is ViewColumn & { defaultSortOrder: 'ascend' | 'descend' } => !!col.defaultSortOrder);
    this._sorter = c ? { columnKey: c._key, order: c.defaultSortOrder } : null;
    this._filters = Object.fromEntries(cols.filter((col) => col.defaultFilteredValue).map((col) => [col._key, col.defaultFilteredValue as unknown[]]));
  }

  _keyOf(p: ElementProps<typeof EuiTable>): (record: unknown) => string | number {
    const data = Array.isArray(p.dataSource) ? p.dataSource : [];
    const rowKey = p.rowKey;
    if (this._indexFor !== data) {
      this._indexFor = data;
      this._index = new Map(data.map((r, i) => [r, i]));
    }
    const index = this._index as Map<unknown, number>;
    // a row's key: rowKey(row), else its rowKey field, else its index in dataSource
    return (record) => (typeof rowKey === 'function' ? rowKey(record) : (((record as Record<string, unknown> | null | undefined)?.[rowKey] ?? index.get(record)) as string | number));
  }

  /** The selected row keys (controlled by rowSelection.selectedRowKeys, else kept here). */
  get selectedRowKeys(): (string | number)[] {
    const rs = this.prop('rowSelection');
    return rs?.selectedRowKeys ?? this._selected ?? rs?.defaultSelectedRowKeys ?? [];
  }

  set selectedRowKeys(keys: (string | number)[]) {
    this._selected = [...keys];
    this.requestUpdate();
  }

  // ---------- rendering

  override render(p: ElementProps<typeof EuiTable>): void {
    const part = this.parts(p);
    const texts = this.texts('Table', p.locale);
    const cols = this._cols(p);
    this._seed(p, cols);
    const data = Array.isArray(p.dataSource) ? p.dataSource : [];
    const getKey = this._keyOf(p);

    // remember the focused control, so it can be focused again after the parts are rebuilt
    const active = document.activeElement as Keyed | null;
    const focusKey = active && this.contains(active) ? active._euiKey : undefined;

    // --- data pipeline: filter -> sort -> page (as in React)
    let rows = data.filter((record) =>
      cols.every((c) => {
        const chosen = this._filters[c._key];
        if (chosen?.length && c.filters) {
          const test = typeof c.onFilter === 'function' ? c.onFilter : (v: unknown, r: unknown) => getValue(r, c.dataIndex) === v;
          if (!chosen.some((v) => test(v, record))) return false;
        }
        return true;
      })
    );
    const sorter = this._sorter;
    const sortCol = sorter && cols.find((c) => c._key === sorter.columnKey);
    if (sortCol) {
      const cmp = typeof sortCol.sorter === 'function' ? sortCol.sorter : (a: unknown, b: unknown) => defaultCompare(getValue(a, sortCol.dataIndex), getValue(b, sortCol.dataIndex));
      const dir = sorter.order === 'descend' ? -1 : 1;
      rows = [...rows].sort((a, b) => dir * cmp(a, b));
    }
    const pagination: TablePagination | null = p.pagination === false ? null : { ...(p.pagination && typeof p.pagination === 'object' ? p.pagination : {}) };
    const pageSize = pagination?.pageSize ?? pagination?.defaultPageSize ?? 10;
    const total = rows.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(pagination?.current ?? this._page ?? pagination?.defaultCurrent ?? 1, pageCount);
    const pageData = pagination ? rows.slice((current - 1) * pageSize, current * pageSize) : rows;
    this._view = { cols, rows, pageData, current, pageSize, getKey, data, pagination };

    // --- selection
    const rs = p.rowSelection && typeof p.rowSelection === 'object' ? p.rowSelection : null;
    const isRadio = rs?.type === 'radio';
    const selectedKeys = rs?.selectedRowKeys ?? this._selected ?? rs?.defaultSelectedRowKeys ?? [];
    const selectedSet = new Set(selectedKeys);
    const selectable = rs ? pageData.filter((r) => !rs.getCheckboxProps?.(r)?.disabled).map(getKey) : [];
    const selectedOnPage = selectable.filter((k) => selectedSet.has(k)).length;

    // --- look, worked out once per render
    const bordered = !!p.bordered;
    const { cellBase, headBg } = tableLook({ size: p.size, bordered, variant: p.variant });
    const lead = rs ? 1 : 0;
    const colFixed = cols.map((c) => (c.fixed === true || c.fixed === 'left' ? 'left' : c.fixed === 'right' ? 'right' : null));
    const leafFixed: ('left' | 'right' | null)[] = [...Array<'left' | null>(lead).fill(colFixed.includes('left') ? 'left' : null), ...colFixed];
    const hasFixed = leafFixed.some(Boolean);
    const lastLeft = leafFixed.lastIndexOf('left');
    const firstRight = leafFixed.indexOf('right');
    const widths = hasFixed ? this._widths : [];
    const fixedCell = (i: number, where: 'head' | 'body') => {
      const side = leafFixed[i];
      if (!side) return tableFixedCellLook({ side, part: where, headBg });
      let offset = 0;
      if (side === 'left') for (let j = 0; j < i; j++) offset += leafFixed[j] === 'left' ? (widths[j] ?? 0) : 0;
      else for (let j = i + 1; j < leafFixed.length; j++) offset += leafFixed[j] === 'right' ? (widths[j] ?? 0) : 0;
      const shadow = side === 'left' ? i === lastLeft && this._ping.left : i === firstRight && this._ping.right;
      return tableFixedCellLook({ side, part: where, headBg, offset, shadow });
    };
    const { classNames, styles } = p;
    const leadCell = (name: string, index: number, where: 'head' | 'body') => {
      const fx = fixedCell(index, where);
      const cellPart = where === 'head' ? 'header-cell' : 'cell';
      return {
        'data-slot': `table-${name}`,
        className: tw(cx(tableLeadCellClass(cellBase), fx.className), classNames?.[cellPart], classNames?.[name]) || undefined,
        style: styles?.[cellPart] || styles?.[name] ? { ...fx.style, ...styles?.[cellPart], ...styles?.[name] } : fx.style,
      };
    };

    // --- skeleton (made once)
    if (!this._root) {
      this._root = h('div');
      this._titleEl = h('div');
      this._container = h('div');
      this._scroll = h('div', { on: { scroll: () => this._onScroll() } });
      this._table = h('table');
      this._colgroup = h('colgroup');
      this._thead = h('thead');
      this._headRow = h('tr');
      this._tbody = h('tbody');
      this._loading = h('div');
      this._footerEl = h('div');
      this._nav = h('nav');
      this._thead.append(this._headRow);
      this._table.append(this._colgroup, this._thead, this._tbody);
      this._scroll.append(this._table);
      this._container.append(this._scroll);
      this.own(this._root);
      this.slotTarget('title', this._titleEl);
      this.slotTarget('footer', this._footerEl);
    }
    const root = this._root;
    this.applyPart(root, part('root', TABLE_PARTS.root));

    // title
    const hasTitle = !!p.title || this.hasSlotted('title');
    if (hasTitle) {
      this.applyPart(this._titleEl, part('title', tableTitleClass({ bordered })));
      this._titleText?.remove();
      this._titleText = p.title ? this.mark(document.createTextNode(String(p.title))) : null;
      if (this._titleText) this._titleEl.prepend(this._titleText);
    }
    // footer: slot, text attribute, or footer(pageData)
    if (this._footerOwn) for (const n of this._footerOwn) n.parentNode?.removeChild(n);
    this._footerOwn = (typeof p.footer === 'function' ? content(p.footer(pageData)) : p.footer ? [String(p.footer)] : []).map((n) => this.mark(typeof n === 'string' ? document.createTextNode(n) : n));
    const hasFooter = this._footerOwn.length > 0 || this.hasSlotted('footer');
    if (hasFooter) {
      this.applyPart(this._footerEl, part('footer', tableFooterClass({ bordered })));
      this._footerEl.prepend(...this._footerOwn);
    }

    this.applyPart(this._container, part('container', tableContainerClass({ bordered, hasTitle, hasFooter })));
    const scrollY = p.scrollConfig?.y;
    this.applyPart(this._scroll, part('scroll', TABLE_PARTS.scroll, scrollY ? { maxHeight: scrollY } : undefined));
    const minWidth = p.scrollConfig?.x === true ? 'max-content' : p.scrollConfig?.x;
    this.applyPart(this._table, part('table', tableClass(), minWidth ? { minWidth } : undefined));
    setAttrs(this._table, { 'aria-label': p.label ?? null, 'aria-labelledby': p.labelledby ?? null });

    // colgroup
    this._colgroup.replaceChildren(
      ...(rs ? [h('col', { style: { width: ROW_ESTIMATE_CELL } })] : []),
      ...cols.map((c) => h('col', c.width ? { style: { width: c.width } } : {}))
    );

    // --- header
    this.applyPart(this._thead, part('thead', tableHeadClass(headBg)));
    this.applyPart(this._headRow, part('header-row'));
    const headCells: HTMLTableCellElement[] = [];
    if (rs) {
      const th = h('th');
      this.applyPart(th, leadCell('selection', 0, 'head'));
      if (!isRadio) {
        const box = this._choice('checkbox', {
          label: texts.selectAll,
          checked: selectable.length > 0 && selectedOnPage === selectable.length,
          indeterminate: selectedOnPage > 0 && selectedOnPage < selectable.length,
          key: 'select-all',
          onChange: () => {
            const pageSet = new Set(selectable);
            this._setSelection(selectedOnPage === selectable.length ? selectedKeys.filter((k) => !pageSet.has(k)) : [...new Set([...selectedKeys, ...selectable])]);
          },
        });
        th.append(box);
      }
      headCells.push(th);
    }
    const sorterPart = part('sorter', TABLE_PARTS.sorter);
    cols.forEach((c, ci) => {
      const fx = fixedCell(lead + ci, 'head');
      const order = sorter?.columnKey === c._key ? sorter.order : null;
      const th = h('th');
      const thPart = part('header-cell', tableHeaderCellClass({ cellBase, align: c.align, fixedClass: fx.className }), fx.style);
      if (c.className) thPart.className = tw(thPart.className, c.className);
      this.applyPart(th, thPart);
      setAttrs(th, { 'aria-sort': order ? (order === 'ascend' ? 'ascending' : 'descending') : null });
      const box = h('div', { className: tableHeaderContentClass(c.align) });
      if (c.sorter) {
        const btn = h('button', { attrs: { type: 'button' }, on: { click: () => this._toggleSort(c) } }, [
          ...content(c.title),
          h('span', { className: TABLE_PARTS.sorterIcons, attrs: { 'aria-hidden': 'true' } }, [
            svgIcon(ChevronUp, { className: tableSortIconClass('up', order === 'ascend'), strokeWidth: 3 }),
            svgIcon(ChevronDown, { className: tableSortIconClass('down', order === 'descend'), strokeWidth: 3 }),
          ]),
        ]);
        this.applyPart(btn, sorterPart);
        (btn as Keyed)._euiKey = `sort:${c._key}`;
        box.append(btn);
      } else box.append(...content(c.title));
      if (Array.isArray(c.filters) && c.filters.length > 0) {
        const activeFilter = (this._filters[c._key] ?? []).length > 0;
        const fb = h('button', { attrs: { type: 'button', 'aria-label': texts.filterTitle, 'aria-expanded': String(this._popup?.colKey === c._key) } }, [
          svgIcon(Filter, { className: tableFilterIconClass(activeFilter) }),
        ]);
        this.applyPart(fb, part('filter', tableFilterButtonClass(activeFilter)));
        fb.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this._popup?.colKey === c._key) this._closePopup(true);
          else this._openFilter(c, fb, texts);
        });
        (fb as Keyed)._euiKey = `filter:${c._key}`;
        if (this._popup?.colKey === c._key) this._popup.button = fb;
        box.append(fb);
      }
      th.append(box);
      headCells.push(th);
    });
    this._headRow.replaceChildren(...headCells);

    // --- body
    this.applyPart(this._tbody, part('tbody', tableBodyClass({ bordered })));
    const colCount = cols.length + lead;
    const trs: HTMLElement[] = [];
    if (pageData.length === 0) {
      const td = h('td', { attrs: { colspan: colCount } }, [this._empty(texts.emptyText)]);
      this.applyPart(td, part('empty', TABLE_PARTS.empty));
      trs.push(h('tr', {}, [td]));
    } else {
      const bodyCells = cols.map((c, ci) => {
        const fx = fixedCell(lead + ci, 'body');
        const cp = part('cell', tableBodyCellClass({ cellBase, align: c.align, ellipsis: c.ellipsis, fixedClass: fx.className }), fx.style);
        return { className: c.className ? tw(cp.className ?? '', c.className) : (cp.className ?? ''), style: cp.style };
      });
      const selBody = rs ? leadCell('selection', 0, 'body') : null;
      const rowCls: Record<string, string> = {};
      const rowClassOf = (selected: boolean, stripe: boolean, clickable: boolean) => {
        const k = `${+selected}${+stripe}${+clickable}`;
        return (rowCls[k] ??= part('row', tableRowClass({ selected, stripe, clickable })).className ?? '');
      };
      const rowStyle = styles?.row;
      pageData.forEach((record, i) => {
        const key = getKey(record);
        const selected = selectedSet.has(key);
        const rowProps: TableRowProps = (typeof p.onRow === 'function' && p.onRow(record, i)) || {};
        const rowClass = typeof p.rowClassName === 'function' ? p.rowClassName(record, i) : p.rowClassName;
        const tr = h('tr', {
          className: cx(rowClassOf(selected, !!p.striped && i % 2 === 1, !!rowProps.onClick), rowClass, rowProps.className),
          attrs: { 'data-slot': 'table-row', 'aria-selected': rs ? String(selected) : null },
          style: rowStyle && rowProps.style ? { ...rowStyle, ...rowProps.style } : (rowProps.style ?? rowStyle),
        });
        tr.addEventListener('click', (e) => {
          rowProps.onClick?.(e);
          this.emit('row-click', { record, index: i, event: e } satisfies TableRowClickDetail);
        });
        if (rowProps.onDoubleClick) tr.addEventListener('dblclick', rowProps.onDoubleClick);
        if (rs && selBody) {
          const td = h('td');
          this.applyPart(td, selBody);
          const disabled = !!rs.getCheckboxProps?.(record)?.disabled;
          td.append(
            this._choice(isRadio ? 'radio' : 'checkbox', {
              label: texts.selectRow,
              checked: selected,
              disabled,
              key: `select:${String(key)}`,
              onChange: () => this._setSelection(isRadio ? [key] : selectedSet.has(key) ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key]),
            })
          );
          tr.append(td);
        }
        cols.forEach((c, ci) => {
          const own = typeof c.onCell === 'function' ? c.onCell(record, i) : undefined;
          if (own && (own.colSpan === 0 || own.rowSpan === 0)) return;
          const bc = bodyCells[ci];
          const value = getValue(record, c.dataIndex);
          const shown = typeof c.render === 'function' ? c.render(value, record, i) : value;
          const td = h(
            'td',
            {
              className: own?.className ? tw(bc.className, own.className) : bc.className,
              attrs: {
                'data-slot': 'table-cell',
                title: c.ellipsis && (shown === null || typeof shown !== 'object') ? String(shown ?? '') : null,
                colspan: own?.colSpan ?? null,
                rowspan: own?.rowSpan ?? null,
              },
              style: own?.style ? { ...bc.style, ...own.style } : bc.style,
            },
            content(shown)
          );
          tr.append(td);
        });
        trs.push(tr);
      });
    }
    this._tbody.replaceChildren(...trs);

    // --- loading overlay
    if (p.loading) {
      if (!this._loading.firstChild) this._loading.append(this._spinner());
      this.applyPart(this._loading, part('loading', TABLE_PARTS.loading));
      const spin = this._loading.querySelector<HTMLElement>('[role="status"]');
      spin?.setAttribute('aria-label', this.texts('Spin').loading);
    }

    // --- pager
    const showPager = !!pagination && !(pagination.hideOnSinglePage && pageCount <= 1);
    if (showPager && pagination) this._renderPager(pagination, { current, pageSize, total, pageCount, texts, rootCls: tw(part.cls('pagination', TABLE_PARTS.pagination), pagination.className), rootStyle: part.sty('pagination', pagination.style) });

    // --- parts in order
    const kids = [hasTitle ? this._titleEl : null, this._container, hasFooter ? this._footerEl : null, showPager ? this._nav : null].filter((k): k is HTMLElement => !!k);
    for (const n of [this._titleEl, this._footerEl, this._nav]) if (!kids.includes(n) && n.parentNode === root) root.removeChild(n);
    kids.forEach((k, i) => {
      if (root.childNodes[i] !== k) root.insertBefore(k, root.childNodes[i] ?? null);
    });
    if (p.loading && this._loading.parentNode !== this._container) this._container.append(this._loading);
    if (!p.loading && this._loading.parentNode) this._loading.remove();

    // focus back on the rebuilt control
    if (focusKey) {
      const again = [...root.querySelectorAll<HTMLElement>('button, input')].find((el) => (el as Keyed)._euiKey === focusKey);
      again?.focus();
    }

    // the popup's filter list follows the column (closed when its column went away)
    if (this._popup && !cols.some((c) => c._key === this._popup?.colKey)) this._closePopup(false);

    // fixed columns: measure the header cells for the sticky offsets
    if (hasFixed) this._watchSize();
    if (hasFixed) this._measure();
  }

  /**
   * The library's checkbox / radio box (same look as Checkbox and Radio).
   */
  _choice(type: 'checkbox' | 'radio', { label, checked, indeterminate = false, disabled = false, key, onChange }: ChoiceOptions): HTMLSpanElement {
    const input = h('input', { className: choiceInputClass(type), attrs: { type, 'aria-label': label, disabled } });
    input.checked = checked;
    input.indeterminate = indeterminate;
    (input as Keyed)._euiKey = key;
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('change', onChange);
    const marks =
      type === 'radio'
        ? [h('span', { className: CHOICE_PARTS.dot, attrs: { 'aria-hidden': 'true' } })]
        : [svgIcon(Check, { className: CHOICE_PARTS.check, strokeWidth: 3.5 }), svgIcon(Minus, { className: CHOICE_PARTS.dash, strokeWidth: 3.5 })];
    return h('span', { className: cx(CHOICE_PARTS.wrapper, 'align-middle', disabled && 'opacity-40') }, [input, ...marks]);
  }

  /** The small empty picture + text (same look as Empty with the simple image). */
  _empty(text: string): HTMLDivElement {
    return h('div', { className: 'flex flex-col items-center px-2 text-center text-sm my-2', attrs: { 'data-slot': 'empty' } }, [
      h('div', { className: 'flex justify-center mb-2', attrs: { 'data-slot': 'empty-image' } }, [
        h('span', { className: 'flex size-9 items-center justify-center rounded-xl bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65', attrs: { 'aria-hidden': 'true' } }, [
          svgIcon(Inbox, { className: 'size-[18px]' }),
        ]),
      ]),
      h('div', { className: 'text-ink/65 dark:text-ink-dark/65', attrs: { 'data-slot': 'empty-description' }, text }),
    ]);
  }

  /** The loading ring (same look as Spin). */
  _spinner(): HTMLDivElement {
    const ring = svgIcon(
      [
        ['circle', { cx: '12', cy: '12', r: '9.5', stroke: 'currentColor', 'stroke-opacity': '0.18', 'stroke-width': '3' }],
        ['path', { d: 'M21.5 12A9.5 9.5 0 0 0 12 2.5', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round' }],
      ],
      { className: 'animate-spin [animation-duration:0.8s] size-6' }
    );
    ring.setAttribute('data-slot', 'spin-indicator');
    return h('div', { className: 'inline-flex', attrs: { 'data-slot': 'spin' } }, [
      h('div', { className: 'flex flex-col items-center gap-2 text-primary dark:text-primary-light', attrs: { role: 'status' } }, [ring]),
    ]);
  }

  /**
   * The pager under the table (same look and parts as Pagination).
   */
  _renderPager(pg: TablePagination, { current, pageSize, total, pageCount, texts, rootCls, rootStyle }: PagerOptions): void {
    const nav = this._nav;
    const t = { ...this.texts('Pagination'), itemsPerPage: texts.itemsPerPage, prevPage: texts.prevPage, nextPage: texts.nextPage, ...pg.locale };
    const slot = slots('pagination', { className: rootCls, style: rootStyle, classNames: pg.classNames, styles: pg.styles });
    const look = paginationLook({ size: pg.size, variant: pg.variant });
    const disabled = !!pg.disabled;
    const root = slot('root', paginationRootClass({ align: pg.align, disabled }));
    this.applyPart(nav, root);
    nav.setAttribute('aria-label', 'Pagination');
    const go = (page: number) => this._changePage(Math.min(Math.max(1, page), pageCount), pageSize);
    const button = (name: string, base: string, label: string, off: boolean, onClick: () => void, kids: Child[], key: string) => {
      const b = h('button', { attrs: { type: 'button', 'aria-label': label || null, disabled: off }, on: { click: onClick } }, kids);
      this.applyPart(b, slot(name, base));
      (b as Keyed)._euiKey = key;
      return b;
    };
    const kids: Node[] = [];
    if (typeof pg.showTotal === 'function') {
      const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
      const to = Math.min(current * pageSize, total);
      const span = h('span', {}, content(pg.showTotal(total, [from, to])));
      this.applyPart(span, slot('total', PAGINATION_PARTS.total));
      kids.push(span);
    }
    const arrow = (shape: IconShapes) => svgIcon(shape, { className: PAGINATION_PARTS.arrow });
    const prev = button('prev', look.prev, t.prevPage, disabled || current <= 1, () => go(current - 1), look.minimal ? [arrow(ChevronLeft), t.prevText] : [arrow(ChevronLeft)], 'prev');
    const next = button('next', look.next, t.nextPage, disabled || current >= pageCount, () => go(current + 1), look.minimal ? [t.nextText, arrow(ChevronRight)] : [arrow(ChevronRight)], 'next');
    kids.push(prev);
    if (look.minimal) {
      const of = h('span', { attrs: { 'aria-live': 'polite' }, text: typeof t.pageOf === 'function' ? t.pageOf(current, pageCount) : `${current} / ${pageCount}` });
      this.applyPart(of, slot('page-of', PAGINATION_PARTS.pageOf));
      kids.push(of);
    } else {
      const active = slot('item', look.active);
      if (pg.classNames?.['item-active']) active.className = tw(active.className ?? '', pg.classNames['item-active']);
      if (pg.styles?.['item-active']) active.style = { ...active.style, ...pg.styles['item-active'] };
      for (const item of pageItems(current, pageCount)) {
        if (typeof item === 'number') {
          const b = h('button', { attrs: { type: 'button', 'aria-current': item === current ? 'page' : null, disabled }, on: { click: () => go(item) }, text: String(item) });
          this.applyPart(b, item === current ? active : slot('item', look.button));
          (b as Keyed)._euiKey = `page:${item}`;
          kids.push(b);
        } else {
          const back = item === 'prev-more';
          const label = back ? t.prev5 : t.next5;
          const b = button('jump', look.button, label, disabled, () => go(current + (back ? -5 : 5)), [h('span', { className: PAGINATION_PARTS.jumpDots, text: '•••' }), svgIcon(back ? ChevronsLeft : ChevronsRight, { className: PAGINATION_PARTS.jumpIcon })], item);
          b.className = cx('group/jump', b.className);
          b.setAttribute('title', label);
          kids.push(b);
        }
      }
    }
    kids.push(next);
    nav.replaceChildren(...kids);
  }

  // ---------- actions

  _emitChange(next: { current?: number; pageSize?: number; filters?: Record<string, unknown[]>; sorter?: SortState | null }): void {
    const v = this._view;
    if (!v) return;
    const s = next.sorter !== undefined ? next.sorter : this._sorter;
    const col = s && v.cols.find((c) => c._key === s.columnKey);
    const detail: TableChangeDetail = {
      pagination: { current: next.current ?? v.current, pageSize: next.pageSize ?? v.pageSize },
      filters: next.filters ?? this._filters,
      sorter: s ? { column: col as ViewColumn | undefined, columnKey: s.columnKey, field: col?.dataIndex, order: s.order } : {},
    };
    this.emit('change', detail);
  }

  _changePage(page: number, size: number): void {
    if (page === this._view?.current) return;
    this._page = page;
    this._view?.pagination?.onChange?.(page, size);
    this._emitChange({ current: page, pageSize: size });
    this.requestUpdate();
  }

  _toggleSort(col: ViewColumn): void {
    const s = this._sorter;
    const order = s?.columnKey !== col._key ? 'ascend' : s.order === 'ascend' ? 'descend' : null;
    this._sorter = order ? { columnKey: col._key, order } : null;
    this._touched = true;
    this._emitChange({ sorter: this._sorter });
    this.requestUpdate();
  }

  _confirmFilter(col: ViewColumn, values: unknown[]): void {
    this._filters = { ...this._filters, [col._key]: values };
    this._touched = true;
    const v = this._view;
    if (v && v.current !== 1) v.pagination?.onChange?.(1, v.pageSize);
    this._page = 1;
    this._emitChange({ filters: this._filters, current: 1 });
    this.requestUpdate();
  }

  _setSelection(keys: (string | number)[]): void {
    const rs = this.prop('rowSelection');
    if (rs?.selectedRowKeys === undefined) this._selected = keys;
    const v = this._view;
    const wanted = new Set(keys);
    const rows = v ? v.data.filter((r) => wanted.has(v.getKey(r))) : [];
    rs?.onChange?.(keys, rows);
    const detail: TableSelectionDetail = { selectedRowKeys: keys, selectedRows: rows };
    this.emit('selection-change', detail);
    this.requestUpdate();
  }

  // ---------- filter popup

  _openFilter(col: ViewColumn, button: HTMLElement, texts: ComponentTextsMap['Table']): void {
    this._closePopup(false);
    // the filter button (and so this popup) exists only for columns with filters
    const filters = col.filters as { text: string; value: unknown }[];
    const draft = [...(this._filters[col._key] ?? [])];
    const panel = h('div', { className: cx(TABLE_PARTS.panel, 'min-w-40'), attrs: { 'data-popup': '' } });
    (panel as EuiOwned).euiOwner = this;
    const list = h('ul', { className: TABLE_PARTS.filterList });
    const reset = h('button', { className: TABLE_PARTS.filterReset, attrs: { type: 'button' }, text: texts.filterReset });
    const sync = () => {
      reset.disabled = draft.length === 0;
      list.querySelectorAll('input').forEach((input, i) => {
        input.checked = draft.includes(filters[i].value);
      });
    };
    for (const f of filters) {
      const box = this._choice('checkbox', {
        label: '',
        checked: draft.includes(f.value),
        key: '',
        onChange: () => {
          const at = draft.indexOf(f.value);
          if (at >= 0) draft.splice(at, 1);
          else draft.push(f.value);
          sync();
        },
      });
      box.querySelector('input')?.removeAttribute('aria-label');
      list.append(h('li', {}, [h('label', { className: TABLE_PARTS.filterOption }, [box, String(f.text ?? f.value)])]));
    }
    reset.addEventListener('click', () => {
      draft.length = 0;
      sync();
    });
    const ok = h('button', { className: TABLE_PARTS.filterConfirm, attrs: { type: 'button' }, text: texts.filterConfirm });
    ok.addEventListener('click', () => {
      this._closePopup(true);
      this._confirmFilter(col, [...draft]);
    });
    panel.append(list, h('div', { className: TABLE_PARTS.filterActions }, [reset, ok]));
    sync();
    document.body.append(panel);

    const place = () => {
      const r = button.getBoundingClientRect();
      const pos = computePosition(r, panel.offsetWidth, panel.offsetHeight, 'bottomRight', 4);
      setStyle(panel, { position: 'fixed', top: pos.top, left: pos.left, ...themeVars(this.config.theme) });
    };
    place();

    const onDown = (e: Event) => {
      const p = this._popup;
      if (!p) return;
      const t = e.target as Node;
      if (!panel.contains(t) && !p.button.contains(t) && !inNestedPopup(e.target, panel)) this._closePopup(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || !panel.contains(document.activeElement)) return;
      if (trapTab(e, panel)) return;
      const options = getFocusable(panel).filter((el) => el.matches('input[type=checkbox]'));
      if (options.includes(document.activeElement as HTMLElement) && moveFocus(e, options)) e.preventDefault();
    };
    const onScroll = (e: Event) => !panel.contains(e.target as Node) && this._closePopup(false);
    const onResize = () => this._closePopup(false);
    const unEsc = escapeLayer(() => this._closePopup(true));
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    this._popup = {
      el: panel,
      colKey: col._key,
      draft,
      button,
      cleanup: () => {
        unEsc();
        document.removeEventListener('mousedown', onDown);
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('resize', onResize);
        panel.remove();
      },
    };
    button.setAttribute('aria-expanded', 'true');
    // land inside the panel (it sits at the end of <body>, out of the normal Tab order)
    const first = getFocusable(panel)[0] ?? panel.querySelector('input');
    first?.focus({ preventScroll: true });
  }

  /**
   * @param refocus  give the focus back to the filter button
   */
  _closePopup(refocus: boolean): void {
    const p = this._popup;
    if (!p) return;
    this._popup = null;
    const inside = p.el.contains(document.activeElement);
    p.cleanup();
    p.button.setAttribute('aria-expanded', 'false');
    if (refocus || inside) p.button.focus();
  }

  // ---------- fixed columns

  _watchSize(): void {
    if (this._ro || typeof ResizeObserver === 'undefined') return;
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this._table);
    this._ro.observe(this._scroll);
  }

  _measure(): void {
    const next = [...this._headRow.children].map((th) => th.getBoundingClientRect().width);
    const same = next.length === this._widths.length && next.every((v, i) => v === this._widths[i]);
    if (!same) this._widths = next;
    if (!this._updatePing() || !same) this.requestUpdate();
  }

  /** Reads the scroll position; returns true when the edge shadows stay as they are. */
  _updatePing(): boolean {
    const el = this._scroll;
    const left = el.scrollLeft > 0;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    if (this._ping.left === left && this._ping.right === right) return true;
    this._ping = { left, right };
    return false;
  }

  _onScroll(): void {
    if (!this._view?.cols.some((c) => c.fixed)) return;
    if (!this._updatePing()) this.requestUpdate();
  }
}

EuiTable.define('eui-table');
