import { useEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronLeft, ChevronRight, Clock, Plus } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import Avatar from '../Avatar/Avatar.jsx';
import Tag from '../Tag/Tag.jsx';
import { useControlled } from '../Form/context.js';
import { cardKeyAction, itemsOf, moveItem, positionOf, wipLevel } from '@klaveriuzent/essential-ui-core/KanbanBoard/kanban.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, Clock, Plus };

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);
const DRAG_THRESHOLD = 5; // px the pointer must travel before a press becomes a drag

const DEFAULT_LOCALE = {
  empty: 'No items',
  addCard: 'Add card',
  collapseColumn: 'Fold column',
  expandColumn: 'Unfold column',
  collapseLane: 'Fold lane',
  expandLane: 'Unfold lane',
  grabbed: (title, column) => `${title} picked up in ${column}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
  moved: (title, column, position) => `${title} moved to ${column}, position ${position}.`,
  dropped: (title, column) => `${title} dropped in ${column}.`,
  cancelled: (title) => `Move of ${title} cancelled.`,
};

/** Column (or lane cell) box per variant; minimal has none. */
const COLUMN_BOX = {
  filled: 'rounded-lg bg-page dark:bg-white/5',
  outlined: 'rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark',
  colored: 'rounded-lg',
  minimal: '',
};

/** Card look per cardVariant (independent of the column look). */
const CARD = {
  elevated: 'bg-surface shadow-xs ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10',
  outlined: 'bg-surface ring-1 ring-line dark:bg-surface-dark dark:ring-line-dark',
  filled: 'bg-black/[0.04] ring-1 ring-transparent dark:bg-white/[0.06]',
  accent: 'border-l-4 bg-surface shadow-xs ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10',
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const shortDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
const tagOf = (t) => (typeof t === 'string' ? { label: t } : t);

/**
 * Board of columns with cards that can be dragged between and inside columns, e.g. requests moving
 * Draft → Submitted → Approved → Ordered. Items are one flat array; each names its column in `columnField`.
 * Keyboard: focus a card (Tab). Enter opens it (onItemClick; without onItemClick Enter picks it up too).
 * Space picks it up, the arrow keys move it (up / down inside the column, left / right to the next
 * column), Space or Enter drops it, Escape puts it back. Each step is announced to screen readers.
 * Keys pressed inside the card's own controls (from itemRender) are left to those controls.
 *
 * Without itemRender a card shows the item's tags, title, description, assignees, due date and progress.
 *
 * @param {{key, title, color?, limit?}[]} columns   limit: work-in-progress limit (a bar under the title)
 * @param {object[]} items / defaultItems
 *        built-in card fields: title, description, tags (strings or { label, color }), assignees (names),
 *        due ('YYYY-MM-DD', red when past), progress (0-100), cover (a color or image URL), color (stripe)
 * @param {(items, { item, from, to, fromLane?, toLane?, index }) => void} onChange   after a move
 * @param {(item, from, to, { fromLane, toLane }) => boolean} canMove   return false to refuse a move
 * @param {string} rowKey / columnField  default 'key' / 'column'
 * @param {{key, title, color?}[]} lanes  swimlanes: one row per lane, cards keep `laneField` (default 'lane')
 * @param {'board'|'list'} layout        board (default): columns side by side; list: columns stacked as
 *                                       groups, good for narrow screens
 * @param {'filled'|'outlined'|'colored'|'minimal'} variant   column look
 * @param {'elevated'|'outlined'|'filled'|'accent'} cardVariant   card look, chosen apart from the columns;
 *                                       accent = a thick stripe in the item's color (or its column's)
 * @param {'default'|'small'} size       small: tighter cards and text
 * @param {string} colorField            item field with a color for a stripe on the card's left (default 'color')
 * @param {boolean} collapsible          columns (and lanes) can be folded; a folded column still takes cards
 * @param {string[]} collapsedColumns / defaultCollapsedColumns / onCollapse(keys)
 * @param {(column, lane) => void} onAddItem   shows "+ Add card" at the bottom of every column / cell
 * @param {(item, { column, lane }) => React.ReactNode} itemRender   own card content; the drag, keyboard and
 *                                       click handling stay on the card around it
 * @param {(column, count, items) => React.ReactNode} columnHeaderRender   own column title (replaces the title,
 *                                       dot and count; columnExtra and the fold button stay)
 * @param {(item) => void} onItemClick   a click or tap (not a drag), or Enter on a focused card
 * @param {(column, items) => React.ReactNode} columnExtra   content at the right of a column title
 * @param {number|string|'auto'} columnWidth   'auto' (default): columns share the width (at least 12rem)
 * @param {number|string} height         max height of the card lists (they scroll); default none
 * @param {boolean} disabled             no dragging
 * @param {object} locale                texts, incl. screen reader announcements
 * @param {object} classNames / styles   class / style per part: root, column, column-header, column-title, count,
 *                                       wip, list, card, add, empty, lane, lane-header, folded
 *                                       (parts carry data-slot="kanban-board-<part>")
 * Defaults for every KanbanBoard can come from <ConfigProvider components={{ KanbanBoard: {...} }}>.
 */
export default function KanbanBoard(props) {
  const {
  columns = [],
  items: itemsProp,
  defaultItems = [],
  onChange,
  canMove,
  rowKey = 'key',
  columnField = 'column',
  lanes,
  laneField = 'lane',
  layout = 'board',
  itemRender,
  onItemClick,
  onAddItem,
  columnExtra,
  columnWidth = 'auto',
  height,
  disabled = false,
  variant = 'filled',
  cardVariant = 'elevated',
  size = 'default',
  colorField = 'color',
  collapsible = false,
  collapsedColumns,
  defaultCollapsedColumns = [],
  onCollapse,
  locale: localeProp,
  columnHeaderRender,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('KanbanBoard', props);
  const slot = slots('kanban-board', { className, style, classNames, styles });
  const { ChevronDown, ChevronLeft, ChevronRight, Clock, Plus } = useIcons(ICONS);
  const locale = useComponentLocale('KanbanBoard', DEFAULT_LOCALE, localeProp);
  const small = size === 'small';
  const laned = Array.isArray(lanes) && lanes.length > 0;
  // the list layout ignores lanes: cards group per column only, and a move keeps the item's lane
  const lf = laned && layout === 'board' ? laneField : undefined;
  const [items, setItems] = useControlled(itemsProp, defaultItems);
  const list = items ?? [];
  const opts = { rowKey, field: columnField, laneField: lf };
  const [collapsed, setCollapsed] = useControlled(collapsedColumns, defaultCollapsedColumns);
  const folded = collapsible ? (collapsed ?? []) : [];
  const [foldedLanes, setFoldedLanes] = useState([]);
  const [drag, setDrag] = useState(null); // { key, x, y, dx, dy, width, over: { column, lane, index } | null }
  const [held, setHeld] = useState(null); // keyboard: { key, snapshot }
  const [announce, setAnnounce] = useState('');
  const boardRef = useRef(null);
  const press = useRef(null);
  const dragRef = useRef(null); // latest drag state for the pointer-up handler
  dragRef.current = drag;

  const toggleColumn = (k) => {
    const next = folded.includes(k) ? folded.filter((x) => x !== k) : [...folded, k];
    setCollapsed(next);
    onCollapse?.(next);
  };
  const toggleLane = (k) => setFoldedLanes((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));
  const titleOfColumn = (k) => columns.find((c) => c.key === k)?.title ?? String(k);
  const titleOfItem = (it) => (typeof it?.title === 'string' ? it.title : String(it?.[rowKey] ?? ''));
  const cellItems = (column, lane) => itemsOf(list, column, columnField, { laneField: lf, lane });

  const commit = (key, to, index, toLane) => {
    const item = list.find((it) => it[rowKey] === key);
    if (!item) return false;
    const from = item[columnField];
    const fromLane = lf ? item[lf] : undefined;
    const laneTo = lf ? (toLane !== undefined ? toLane : fromLane) : undefined;
    if (canMove && (from !== to || fromLane !== laneTo) && canMove(item, from, to, { fromLane, toLane: laneTo }) === false) return false;
    const next = moveItem(list, key, to, index, { ...opts, toLane: laneTo });
    setItems(next);
    onChange?.(next, { item: next.find((it) => it[rowKey] === key), from, to, ...(lf ? { fromLane, toLane: laneTo } : {}), index });
    setAnnounce(locale.moved(titleOfItem(item), titleOfColumn(to), index + 1));
    return true;
  };

  // ---- pointer dragging (mouse, touch and pen) ----
  const laneOf = (raw) => (laned ? lanes.find((l) => String(l.key) === raw)?.key : undefined);
  const targetAt = (x, y, key) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-kanban-cell]');
    if (!el || !boardRef.current?.contains(el)) return null;
    const column = columns.find((c) => String(c.key) === el.dataset.kanbanColumn)?.key;
    if (column === undefined) return null;
    const lane = laneOf(el.dataset.kanbanLane);
    // a folded column has no visible cards: a drop goes to its end
    if (el.dataset.kanbanFolded) return { column, lane, index: cellItems(column, lane).filter((it) => it[rowKey] !== key).length };
    const cards = [...el.querySelectorAll('[data-kanban-card]')].filter((c) => c.dataset.kanbanCard !== String(key));
    const index = cards.filter((c) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2 < y;
    }).length;
    return { column, lane, index };
  };

  useEffect(() => {
    if (!drag) return undefined;
    const move = (e) => {
      e.preventDefault();
      setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, over: targetAt(e.clientX, e.clientY, d.key) });
    };
    const up = () => {
      const d = dragRef.current;
      setDrag(null);
      if (d?.over) commit(d.key, d.over.column, d.over.index, d.over.lane);
    };
    const key = (e) => e.key === 'Escape' && setDrag(null);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    const root = document.documentElement;
    const prev = root.style.cursor;
    root.style.cursor = 'grabbing';
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      root.style.cursor = prev;
    };
  }, [drag?.key]); // eslint-disable-line react-hooks/exhaustive-deps -- listeners live for one drag

  const onPointerDown = (e, item) => {
    if (disabled || e.button > 0 || held) return;
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { item, x: e.clientX, y: e.clientY, rect: r, dragged: false };
    const move = (ev) => {
      const p = press.current;
      if (!p || p.dragged) return;
      if (Math.hypot(ev.clientX - p.x, ev.clientY - p.y) < DRAG_THRESHOLD) return;
      p.dragged = true;
      setDrag({
        key: item[rowKey],
        x: ev.clientX,
        y: ev.clientY,
        dx: p.x - p.rect.left,
        dy: p.y - p.rect.top,
        width: p.rect.width,
        over: targetAt(ev.clientX, ev.clientY, item[rowKey]),
      });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      const p = press.current;
      press.current = null;
      if (p && !p.dragged) onItemClick?.(p.item);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  // ---- keyboard moving: up / down inside the cell, left / right to the next column (same lane) ----
  const onKeyDown = (e, item) => {
    const key = item[rowKey];
    // keys pressed inside the card's own controls (a link, a button in itemRender) belong to them
    if (e.target !== e.currentTarget) return;
    const action = cardKeyAction(e.key, { held: !!held && held.key === key, clickable: !!onItemClick });
    if (!held || held.key !== key) {
      if (action === 'open') {
        e.preventDefault();
        onItemClick(item);
      } else if (action === 'pick' && !disabled && !held) {
        e.preventDefault();
        setHeld({ key, snapshot: list });
        setAnnounce(locale.grabbed(titleOfItem(item), titleOfColumn(item[columnField])));
      }
      return;
    }
    const pos = positionOf(list, key, opts);
    const colIndex = columns.findIndex((c) => c.key === pos.column);
    let moved = false;
    if (e.key === 'ArrowUp' && pos.index > 0) moved = commit(key, pos.column, pos.index - 1, pos.lane);
    else if (e.key === 'ArrowDown' && pos.index < cellItems(pos.column, pos.lane).length - 1) moved = commit(key, pos.column, pos.index + 1, pos.lane);
    else if (e.key === 'ArrowLeft' && colIndex > 0) moved = commit(key, columns[colIndex - 1].key, Number.MAX_SAFE_INTEGER, pos.lane);
    else if (e.key === 'ArrowRight' && colIndex < columns.length - 1) moved = commit(key, columns[colIndex + 1].key, Number.MAX_SAFE_INTEGER, pos.lane);
    else if (action === 'drop') {
      e.preventDefault();
      setHeld(null);
      setAnnounce(locale.dropped(titleOfItem(item), titleOfColumn(pos.column)));
      return;
    } else if (action === 'cancel') {
      e.preventDefault();
      const back = positionOf(held.snapshot, key, opts);
      setItems(held.snapshot);
      onChange?.(held.snapshot, { item, from: pos.column, to: back?.column, index: back?.index });
      setHeld(null);
      setAnnounce(locale.cancelled(titleOfItem(item)));
      return;
    }
    if (e.key.startsWith('Arrow')) e.preventDefault();
    // the card re-mounts in its new place: keep the focus on it
    if (moved) requestAnimationFrame(() => boardRef.current?.querySelector(`[data-kanban-card="${CSS.escape(String(key))}"]`)?.focus());
  };

  // ---- cards ----
  const stripeColor = (item) => item?.[colorField] ?? (cardVariant === 'accent' ? (columns.find((c) => c.key === item?.[columnField])?.color ?? 'primary') : undefined);
  const builtInCard = (item) => {
    const tags = (item.tags ?? []).map(tagOf);
    const overdue = item.due && item.due < todayISO();
    const people = item.assignees ?? (item.assignee ? [item.assignee] : []);
    const footer = people.length > 0 || item.due || item.progress !== undefined;
    return (
      <>
        {item.cover && (
          <div
            aria-hidden="true"
            className={cx('rounded bg-cover bg-center', small ? 'mb-1.5 h-12' : 'mb-2.5 h-20')}
            style={{ background: /^(https?:|\/|data:)/.test(item.cover) ? `center / cover url("${item.cover}")` : colorVar(item.cover) }}
          />
        )}
        {tags.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1">
            {tags.map((t) => (
              <Tag key={t.label} color={t.color ?? 'default'} className="text-[11px] leading-4">
                {t.label}
              </Tag>
            ))}
          </div>
        )}
        <div className="font-medium">{item.title}</div>
        {item.description && <div className="mt-0.5 line-clamp-2 text-ink/65 dark:text-ink-dark/65">{item.description}</div>}
        {item.progress !== undefined && (
          <div className="mt-2 flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
              <span className={cx('block h-full rounded-full', item.progress >= 100 ? 'bg-success' : 'bg-primary')} style={{ width: `${Math.min(100, item.progress)}%` }} />
            </span>
            <span className="tabular-nums">{Math.round(item.progress)}%</span>
          </div>
        )}
        {footer && (
          <div className={cx('flex items-center justify-between gap-2', small ? 'mt-1.5' : 'mt-2.5')}>
            {people.length > 0 ? (
              <Avatar.Group max={{ count: 3 }} size={small ? 20 : 24}>
                {people.map((name) => (
                  <Avatar key={name} variant="gradient" seed={name}>
                    {name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)}
                  </Avatar>
                ))}
              </Avatar.Group>
            ) : (
              <span />
            )}
            {item.due && (
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium [&_svg]:size-3',
                  overdue ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65'
                )}
              >
                <Clock />
                {shortDate(item.due)}
              </span>
            )}
          </div>
        )}
      </>
    );
  };
  const cardBody = (item) =>
    itemRender ? itemRender(item, { column: columns.find((c) => c.key === item[columnField]), lane: lf ? item[lf] : undefined }) : builtInCard(item);
  // part classes once per render, not per card
  const cardBase = slot.cls('card', cx('rounded-md outline-none select-none', CARD[cardVariant] ?? CARD.elevated, small ? 'px-2.5 py-2 text-[13px]' : 'p-3 text-sm'));
  const cardUserStyle = styles?.card;
  const cardClass = (item) => cx(cardBase, cardVariant !== 'accent' && item?.[colorField] && 'border-l-[3px]');
  const cardStyle = (item) => {
    const c = stripeColor(item);
    return c || cardUserStyle ? { ...(c ? { borderLeftColor: colorVar(c) } : null), ...cardUserStyle } : undefined;
  };
  const countBase = 'rounded-full px-1.5 text-xs font-medium tabular-nums';
  const countClass = {
    ok: slot.cls('count', cx(countBase, 'bg-black/5 text-ink/75 dark:bg-white/10 dark:text-ink-dark/75')),
    over: slot.cls('count', cx(countBase, 'bg-danger/10 text-danger-strong dark:text-danger-light')),
  };
  const dropLine = <div aria-hidden="true" className="h-0.5 shrink-0 rounded-full bg-primary" />;

  // ---- pieces ----
  const countBadge = (col, count) => {
    const tooMany = col.limit !== undefined && count > col.limit;
    return (
      <span data-slot="kanban-board-count" className={tooMany ? countClass.over : countClass.ok} style={styles?.count}>
        {col.limit !== undefined ? `${count}/${col.limit}` : count}
      </span>
    );
  };
  const wipBar = (col, count) => {
    const w = wipLevel(count, col.limit);
    if (!w) return null;
    return (
      <span aria-hidden="true" {...slot('wip', 'mx-1.5 mb-2 block h-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10')}>
        <span
          className={cx('block h-full rounded-full transition-[width]', w.tone === 'over' ? 'bg-danger' : w.tone === 'near' ? 'bg-warning' : 'bg-success')}
          style={{ width: `${Math.min(1, w.ratio) * 100}%` }}
        />
      </span>
    );
  };
  const tintOf = (col) => colorVar(col.color ?? 'secondary');
  const boxStyle = (col) => (variant === 'colored' ? { borderTop: `3px solid ${tintOf(col)}`, background: `color-mix(in srgb, ${tintOf(col)} 8%, transparent)` } : undefined);
  const iconButton =
    'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4';

  // part props once per render
  const headerClass = cx('flex items-center gap-2 px-1.5', small ? 'pt-0.5' : 'pt-1', variant === 'minimal' ? 'mb-2 border-b-2 pb-2' : small ? 'pb-2' : 'pb-2.5');
  const titleProps = slot('column-title', cx('min-w-0 truncate font-semibold', small ? 'text-[13px]' : 'text-sm'));
  const listClass = cx('flex min-h-16 flex-col overflow-y-auto px-0.5 pb-0.5 [scrollbar-width:thin]', small ? 'gap-1.5' : 'gap-2');
  const listStyle = slot.sty('list', height ? { maxHeight: height } : undefined);
  const addProps = slot(
    'add',
    'flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4'
  );
  const emptyProps = slot('empty', 'py-4 text-center text-xs text-ink/65 dark:text-ink-dark/65');
  const columnHeader = (col, count, colItems, { withFold = true } = {}) => (
    <>
      <header {...slot('column-header', headerClass, variant === 'minimal' ? { borderBottomColor: tintOf(col) } : undefined)}>
        {columnHeaderRender ? (
          columnHeaderRender(col, count, colItems)
        ) : (
          <>
            {col.color && variant !== 'colored' && variant !== 'minimal' && <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: colorVar(col.color) }} />}
            <span {...titleProps}>{col.title}</span>
            {countBadge(col, count)}
          </>
        )}
        {columnExtra && <span className="ml-auto shrink-0 text-xs text-ink/65 dark:text-ink-dark/65">{columnExtra(col, colItems)}</span>}
        {collapsible && withFold && (
          <button
            type="button"
            onClick={() => toggleColumn(col.key)}
            aria-label={`${locale.collapseColumn} ${typeof col.title === 'string' ? col.title : ''}`.trim()}
            aria-expanded="true"
            className={cx(iconButton, !columnExtra && 'ml-auto')}
          >
            {layout === 'list' ? <ChevronDown /> : <ChevronLeft />}
          </button>
        )}
      </header>
      {wipBar(col, count)}
    </>
  );

  /** The droppable list of one column (and lane). */
  const cell = (col, lane, extraClass) => {
    const its = cellItems(col.key, lane);
    const over = drag?.over?.column === col.key && drag.over.lane === lane;
    let shown = 0; // index among the cards other than the dragged one, for the drop line
    return (
      <div
        data-kanban-cell=""
        data-kanban-column={String(col.key)}
        data-kanban-lane={lane === undefined ? '' : String(lane)}
        data-slot="kanban-board-list"
        className={slot.cls('list', cx(listClass, over && 'rounded-md bg-primary/5', extraClass))}
        style={listStyle}
      >
        {its.map((item) => {
          const key = item[rowKey];
          const isDragged = drag?.key === key;
          const isHeld = held?.key === key;
          const line = over && !isDragged && drag.over.index === shown ? dropLine : null;
          if (!isDragged) shown += 1;
          return [
            line && <div key={`line-${String(key)}`}>{line}</div>,
            <div
              key={String(key)}
              data-kanban-card={String(key)}
              data-slot="kanban-board-card"
              tabIndex={0}
              role="button"
              aria-roledescription="draggable card"
              aria-pressed={isHeld || undefined}
              onPointerDown={(e) => onPointerDown(e, item)}
              onKeyDown={(e) => onKeyDown(e, item)}
              style={cardStyle(item)}
              className={cx(
                cardClass(item),
                'focus-visible:ring-2 focus-visible:ring-primary',
                disabled ? 'cursor-default' : 'cursor-grab touch-none',
                isDragged && 'opacity-40',
                isHeld && 'shadow-md ring-2 ring-primary'
              )}
            >
              {cardBody(item)}
            </div>,
          ];
        })}
        {over && drag.over.index >= shown && dropLine}
        {its.length === 0 && !over && !onAddItem && <div {...emptyProps}>{locale.empty}</div>}
        {onAddItem && (
          <button
            type="button"
            onClick={() => onAddItem(col.key, lane)}
            {...addProps}
          >
            <Plus />
            {locale.addCard}
          </button>
        )}
      </div>
    );
  };

  /** A folded column: a slim bar (board) or a header-only group (list); it still takes dropped cards. */
  const foldedColumn = (col, count) =>
    layout === 'list' ? (
      <section key={col.key} data-kanban-cell="" data-kanban-folded="1" data-kanban-column={String(col.key)} data-kanban-lane="" {...slot('folded', cx('p-2', COLUMN_BOX[variant]), boxStyle(col))}>
        <header className="flex items-center gap-2 px-1.5">
          <span className="min-w-0 truncate text-sm font-semibold">{col.title}</span>
          {countBadge(col, count)}
          <button type="button" onClick={() => toggleColumn(col.key)} aria-label={`${locale.expandColumn} ${typeof col.title === 'string' ? col.title : ''}`.trim()} aria-expanded="false" className={cx(iconButton, 'ml-auto')}>
            <ChevronRight />
          </button>
        </header>
      </section>
    ) : (
      <section
        key={col.key}
        data-kanban-cell=""
        data-kanban-folded="1"
        data-kanban-column={String(col.key)}
        data-kanban-lane=""
        aria-label={typeof col.title === 'string' ? col.title : undefined}
        {...slot('folded', cx('flex w-11 shrink-0 flex-col items-center gap-2 py-2', COLUMN_BOX[variant], drag?.over?.column === col.key && 'ring-2 ring-primary/30'), boxStyle(col))}
      >
        <button type="button" onClick={() => toggleColumn(col.key)} aria-label={`${locale.expandColumn} ${typeof col.title === 'string' ? col.title : ''}`.trim()} aria-expanded="false" className={iconButton}>
          <ChevronRight />
        </button>
        {countBadge(col, count)}
        <span className="text-sm font-semibold whitespace-nowrap [writing-mode:vertical-rl]">{col.title}</span>
      </section>
    );

  const dragged = drag && list.find((it) => it[rowKey] === drag.key);
  const columnPad = variant === 'minimal' ? 'px-0.5' : 'p-2';

  let body;
  if (laned && layout === 'board') {
    // swimlanes: column titles once, then one row of cells per lane
    const template = `repeat(${columns.length}, minmax(12rem, 1fr))`;
    const laneProps = slot('lane');
    const laneHeaderProps = slot('lane-header', 'mb-2 flex items-center gap-2 border-b border-line pb-1.5 dark:border-line-dark');
    body = (
      <div className="min-w-fit space-y-3">
        <div className={cx('grid', small ? 'gap-3' : 'gap-4')} style={{ gridTemplateColumns: template }}>
          {columns.map((col) => (
            <div key={col.key} {...slot('column', cx(columnPad, variant === 'minimal' ? '' : COLUMN_BOX[variant], 'pb-0'), boxStyle(col))}>
              {columnHeader(col, itemsOf(list, col.key, columnField).length, itemsOf(list, col.key, columnField), { withFold: false })}
            </div>
          ))}
        </div>
        {lanes.map((lane) => {
          const laneItems = list.filter((it) => it[laneField] === lane.key);
          const isFolded = foldedLanes.includes(lane.key);
          return (
            <section key={lane.key} aria-label={typeof lane.title === 'string' ? lane.title : undefined} {...laneProps}>
              <header {...laneHeaderProps}>
                <button
                  type="button"
                  onClick={() => toggleLane(lane.key)}
                  aria-expanded={!isFolded}
                  aria-label={`${isFolded ? locale.expandLane : locale.collapseLane} ${typeof lane.title === 'string' ? lane.title : ''}`.trim()}
                  className={iconButton}
                >
                  {isFolded ? <ChevronRight /> : <ChevronDown />}
                </button>
                {lane.color && <span aria-hidden="true" className="size-2 rounded-full" style={{ background: colorVar(lane.color) }} />}
                <span className="text-sm font-semibold">{lane.title}</span>
                <span className="rounded-full bg-black/5 px-1.5 text-xs font-medium text-ink/65 tabular-nums dark:bg-white/10 dark:text-ink-dark/65">{laneItems.length}</span>
              </header>
              {!isFolded && (
                <div className={cx('grid', small ? 'gap-3' : 'gap-4')} style={{ gridTemplateColumns: template }}>
                  {columns.map((col) => (
                    <div key={col.key} {...slot('column', cx(columnPad, COLUMN_BOX[variant]), variant === 'colored' ? { background: `color-mix(in srgb, ${tintOf(col)} 6%, transparent)` } : undefined)}>
                      {cell(col, lane.key)}
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    );
  } else if (layout === 'list') {
    // columns stacked as groups (lanes are ignored here); a group folds to its header
    body = (
      <div className={cx('flex flex-col', small ? 'gap-2' : 'gap-3')}>
        {columns.map((col) => {
          const colItems = itemsOf(list, col.key, columnField);
          if (folded.includes(col.key)) return foldedColumn(col, colItems.length);
          return (
            <section key={col.key} aria-label={typeof col.title === 'string' ? col.title : undefined} {...slot('column', cx(columnPad, COLUMN_BOX[variant]), boxStyle(col))}>
              {columnHeader(col, colItems.length, colItems)}
              {cell(col, undefined)}
            </section>
          );
        })}
      </div>
    );
  } else {
    body = (
      <div className={cx('flex', small ? 'gap-3' : 'gap-4')}>
        {columns.map((col) => {
          const colItems = itemsOf(list, col.key, columnField);
          if (folded.includes(col.key)) return foldedColumn(col, colItems.length);
          return (
            <section
              key={col.key}
              aria-label={typeof col.title === 'string' ? col.title : undefined}
              {...slot('column', cx('flex flex-col', columnPad, COLUMN_BOX[variant], columnWidth === 'auto' ? 'min-w-48 flex-1 basis-0' : 'shrink-0'), { ...(columnWidth === 'auto' ? {} : { width: columnWidth }), ...boxStyle(col) })}
            >
              {columnHeader(col, colItems.length, colItems)}
              {cell(col, undefined, 'flex-1')}
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={boardRef} {...rest} {...slot('root', 'overflow-x-auto pb-2 [scrollbar-width:thin]')}>

      {body}
      {dragged &&
        createPortal(
          // the card under the pointer while dragging
          <div
            aria-hidden="true"
            className={cx(cardClass(dragged), 'pointer-events-none fixed z-[1050] rotate-2 text-ink shadow-xl dark:text-ink-dark')}
            style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.width, ...cardStyle(dragged) }}
          >
            {cardBody(dragged)}
          </div>,
          document.body
        )}
      <div aria-live="assertive" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
