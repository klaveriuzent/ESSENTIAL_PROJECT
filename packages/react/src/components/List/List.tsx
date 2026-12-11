import { createContext, Fragment, useContext, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  LIST_EMPTY,
  LIST_ITEM_ACTION,
  LIST_ITEM_MAIN,
  LIST_META_AVATAR,
  LIST_META_CONTENT,
  LIST_META_DESCRIPTION,
  LIST_META_ROOT,
  LIST_META_TITLE,
  listBandClass,
  listItemActionsClass,
  listItemClass,
  listItemExtraClass,
  listItemsClass,
  listLoadMoreClass,
  listPageRange,
  listPaginationClass,
  listRootClass,
} from '@klaveriuzent/essential-ui-core/recipes/list.js';
import type { ListItemLayout, ListItemMetaPart, ListItemPart, ListPart, ListSize } from '@klaveriuzent/essential-ui-core/recipes/list.js';
import { pickResponsive, useBreakpoint } from '../../lib/breakpoints.ts';
import type { Breakpoint } from '../../lib/breakpoints.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Empty from '../Empty/Empty.tsx';
import Pagination from '../Pagination/Pagination.tsx';
import type { PaginationProps } from '../Pagination/Pagination.tsx';
import Spin from '../Spin/Spin.tsx';
import type { SpinProps } from '../Spin/Spin.tsx';
import type { HTMLAttributes, Key, ReactNode } from 'react';

export type { ListItemLayout, ListItemMetaPart, ListItemPart, ListPart, ListSize };

/** Items as a grid of cards: columns per screen width and the gap. */
export interface ListGridConfig {
  /** Gap between cards in pixels: one number, or [horizontal, vertical]. @default 16 */
  gutter?: number | [number, number];
  /** Columns at every width (the widths below win). */
  column?: number;
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  xxl?: number;
}

/** Paging of a List: Pagination props plus where it sits. */
export interface ListPaginationConfig extends PaginationProps {
  /** Above, below or both. @default 'bottom' */
  position?: 'top' | 'bottom' | 'both';
}

export interface ListProps<T = unknown> extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<ListPart> {
  /** The items. */
  dataSource?: T[];
  /** Draws one item, usually a <List.Item>. */
  renderItem?: (item: T, index: number) => ReactNode;
  /** Key of an item: a field name or a function. @default 'key', then the index */
  rowKey?: keyof T | ((item: T) => Key);
  /** Band above the items. */
  header?: ReactNode;
  /** Band below the items. */
  footer?: ReactNode;
  /** Border around the list. @default false */
  bordered?: boolean;
  /** Lines between items. @default true */
  split?: boolean;
  /** Spacing of items. @default 'default' */
  size?: ListSize;
  /** horizontal: actions on the right; vertical: actions under the content and room for a large extra (an image). @default 'horizontal' */
  itemLayout?: ListItemLayout;
  /** Items as a grid of cards. */
  grid?: ListGridConfig;
  /** Loading: a spinner over the items (true or Spin props). */
  loading?: boolean | SpinProps;
  /** Paging: Pagination props, or false for none. With `total` the data is one server page and is not cut. @default false */
  pagination?: false | ListPaginationConfig;
  /** Under the items, e.g. a "Load more" button. */
  loadMore?: ReactNode;
  /** Texts: emptyText is a text (shown in an Empty) or any element. */
  locale?: { emptyText?: ReactNode };
  /** Items written by hand instead of dataSource. */
  children?: ReactNode;
}

const DEFAULT_LOCALE = { emptyText: 'No data' };

interface ListContextValue {
  size: ListSize;
  bordered: boolean;
  split: boolean;
  layout: ListItemLayout;
  grid: boolean;
}
const ListContext = createContext<ListContextValue>({ size: 'default', bordered: false, split: true, layout: 'horizontal', grid: false });

const keyOf = <T,>(item: T, index: number, rowKey?: keyof T | ((item: T) => Key)): Key => {
  if (typeof rowKey === 'function') return rowKey(item);
  const field = rowKey ?? ('key' as keyof T);
  const v = item && typeof item === 'object' ? (item as Record<PropertyKey, unknown>)[field as PropertyKey] : undefined;
  return typeof v === 'string' || typeof v === 'number' ? v : index;
};

const SCREENS: Breakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];

/**
 * A simple list of items: people, files, notifications, recent documents. Each item is a
 * <List.Item> with <List.Item.Meta> (avatar, title, description), actions and an extra. Lighter than
 * a Table when the rows need no columns; `grid` lays the items out as cards.
 * Defaults for every List can come from <ConfigProvider components={{ List: {...} }}>.
 */
function List<T = unknown>(props: ListProps<T>) {
  const {
    dataSource,
    renderItem,
    rowKey,
    header,
    footer,
    bordered = false,
    split = true,
    size = 'default',
    itemLayout = 'horizontal',
    grid,
    loading = false,
    pagination = false,
    loadMore,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('List', props);
  const locale = useComponentLocale('List', DEFAULT_LOCALE, localeProp as Partial<typeof DEFAULT_LOCALE> | undefined) as { emptyText: ReactNode };
  const slot = slots('list', { className, style, classNames, styles });
  const screens = useBreakpoint();

  const paged = pagination !== false && pagination !== undefined;
  const [innerPage, setInnerPage] = useState(paged ? (pagination.defaultCurrent ?? 1) : 1);
  const [innerSize, setInnerSize] = useState(paged ? (pagination.pageSize ?? pagination.defaultPageSize ?? 10) : 10);
  const data = dataSource ?? [];
  const total = paged && pagination.total !== undefined ? pagination.total : data.length;
  const current = paged ? (pagination.current ?? innerPage) : 1;
  const pageSize = paged ? (pagination.pageSize ?? innerSize) : data.length || 1;
  // with `total` the data is already one page from the server
  const [start, end] = paged && pagination.total === undefined ? listPageRange(data.length, current, pageSize) : [0, data.length];
  const shown = data.slice(start, end);

  const byScreen: Partial<Record<Breakpoint, number>> = {};
  for (const s of SCREENS) if (grid?.[s] !== undefined) byScreen[s] = grid[s];
  const columns = grid ? (pickResponsive<number>(byScreen, screens, grid.column ?? 1) ?? 1) : 0;
  const [gapX, gapY] = grid ? (Array.isArray(grid.gutter) ? grid.gutter : [grid.gutter ?? 16, grid.gutter ?? 16]) : [0, 0];

  const ctx: ListContextValue = { size, bordered, split, layout: itemLayout, grid: !!grid };
  const items = renderItem
    ? shown.map((item, i) => <Fragment key={keyOf(item, start + i, rowKey)}>{renderItem(item, start + i)}</Fragment>)
    : children;
  const empty = renderItem ? shown.length === 0 : !children || (Array.isArray(children) && children.length === 0);

  const pager = (top: boolean) => {
    if (!paged) return null;
    const { position = 'bottom', onChange, onShowSizeChange, align = 'end', ...pagerProps } = pagination;
    if (top ? position === 'bottom' : position === 'top') return null;
    return (
      <div {...slot('pagination', listPaginationClass(align, top))}>
        <Pagination
          {...pagerProps}
          current={current}
          pageSize={pageSize}
          total={total}
          onChange={(page, sizeNow) => {
            if (pagination.current === undefined) setInnerPage(page);
            if (pagination.pageSize === undefined) setInnerSize(sizeNow);
            onChange?.(page, sizeNow);
          }}
          onShowSizeChange={onShowSizeChange}
        />
      </div>
    );
  };

  const list = empty ? (
    <div {...slot('empty', LIST_EMPTY)}>{typeof locale.emptyText === 'string' ? <Empty description={locale.emptyText} image="simple" /> : locale.emptyText}</div>
  ) : (
    <ul
      {...slot('items', listItemsClass({ grid: !!grid }), grid ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: gapX, rowGap: gapY } : undefined)}
    >
      {items}
    </ul>
  );
  const spin = loading === true ? {} : loading || null;

  return (
    <ListContext.Provider value={ctx}>
      <div {...rest} {...slot('root', listRootClass({ bordered }))}>
        {header !== undefined && header !== null && <div {...slot('header', listBandClass({ bordered, size }))}>{header}</div>}
        {pager(true)}
        {spin ? (
          <Spin spinning {...spin}>
            {list}
          </Spin>
        ) : (
          list
        )}
        {loadMore !== undefined && loadMore !== null && <div {...slot('loadMore', listLoadMoreClass(bordered))}>{loadMore}</div>}
        {pager(false)}
        {footer !== undefined && footer !== null && <div {...slot('footer', listBandClass({ bordered, size, footer: true }))}>{footer}</div>}
      </div>
    </ListContext.Provider>
  );
}

export interface ListItemProps extends Omit<HTMLAttributes<HTMLLIElement>, 'className' | 'style' | 'children'>, PartProps<ListItemPart> {
  /** Actions: at the end (horizontal) or under the content (vertical), with a line between them. */
  actions?: ReactNode[];
  /** Extra content: at the end, e.g. an amount or a status; in the vertical layout a picture on the right. */
  extra?: ReactNode;
  children?: ReactNode;
}

/** One item of a List. */
function ListItem(props: ListItemProps) {
  const { actions, extra, className, style, classNames, styles, children, ...rest } = useComponentProps('List.Item', props);
  const ctx = useContext(ListContext);
  const slot = slots('list-item', { className, style, classNames, styles });
  const actionList =
    actions && actions.length > 0 ? (
      <ul {...slot('actions', listItemActionsClass(ctx.layout))}>
        {actions.map((a, i) => (
          <li key={i} {...slot('action', LIST_ITEM_ACTION)}>
            {a}
          </li>
        ))}
      </ul>
    ) : null;
  const extraBox = extra !== undefined && extra !== null ? <div {...slot('extra', listItemExtraClass(ctx.layout))}>{extra}</div> : null;
  const itemClass = listItemClass({ size: ctx.size, bordered: ctx.bordered, split: ctx.split, layout: ctx.layout, grid: ctx.grid });
  if (ctx.layout === 'vertical') {
    return (
      <li {...rest} {...slot('root', itemClass)}>
        <div {...slot('main', LIST_ITEM_MAIN)}>
          {children}
          {actionList}
        </div>
        {extraBox}
      </li>
    );
  }
  return (
    <li {...rest} {...slot('root', itemClass)}>
      <div {...slot('main', cx(LIST_ITEM_MAIN, 'flex items-center gap-4'))}>{children}</div>
      {extraBox}
      {actionList}
    </li>
  );
}

export interface ListItemMetaProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'title' | 'children'>, PartProps<ListItemMetaPart> {
  /** Picture on the left, usually an Avatar. */
  avatar?: ReactNode;
  /** Title (a link to the record, a name). */
  title?: ReactNode;
  /** Line(s) under the title. */
  description?: ReactNode;
}

/** Avatar, title and description of a List.Item. */
function ListItemMeta(props: ListItemMetaProps) {
  const { avatar, title, description, className, style, classNames, styles, ...rest } = useComponentProps('List.Item.Meta', props);
  const slot = slots('list-item-meta', { className, style, classNames, styles });
  return (
    <div {...rest} {...slot('root', LIST_META_ROOT)}>
      {avatar !== undefined && avatar !== null && <div {...slot('avatar', LIST_META_AVATAR)}>{avatar}</div>}
      <div {...slot('content', LIST_META_CONTENT)}>
        {title !== undefined && title !== null && <div {...slot('title', LIST_META_TITLE)}>{title}</div>}
        {description !== undefined && description !== null && <div {...slot('description', LIST_META_DESCRIPTION)}>{description}</div>}
      </div>
    </div>
  );
}

ListItem.Meta = ListItemMeta;
List.Item = ListItem;

export default List;
