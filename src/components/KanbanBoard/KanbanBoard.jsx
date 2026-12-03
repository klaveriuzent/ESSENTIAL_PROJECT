import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '../../lib/cx.js';
import { useControlled } from '../Form/context.js';
import { itemsOf, moveItem, positionOf } from './kanban.js';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);
const DRAG_THRESHOLD = 5; // px the pointer must travel before a press becomes a drag

const DEFAULT_LOCALE = {
  empty: 'No items',
  grabbed: (title, column) => `${title} picked up in ${column}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
  moved: (title, column, position) => `${title} moved to ${column}, position ${position}.`,
  dropped: (title, column) => `${title} dropped in ${column}.`,
  cancelled: (title) => `Move of ${title} cancelled.`,
};

/**
 * Board of columns with cards that can be dragged between and inside columns, e.g. requests moving
 * Draft → Submitted → Approved → Ordered. Items are one flat array; each names its column in `columnField`.
 * Keyboard: focus a card, Space / Enter picks it up, arrows move it, Space / Enter drops, Escape cancels.
 *
 * @param {{key, title, color?, limit?}[]} columns   limit: a soft maximum, the count turns red above it
 * @param {object[]} items / defaultItems
 * @param {(items, { item, from, to, index }) => void} onChange   after a move, with the new array
 * @param {(item, from, to) => boolean} canMove   return false to refuse a move (e.g. skipping approval)
 * @param {string} rowKey                default 'key'
 * @param {string} columnField           default 'column'
 * @param {(item) => React.ReactNode} itemRender   card content; default item.title + item.description
 * @param {(item) => void} onItemClick
 * @param {(column, items) => React.ReactNode} columnExtra   content at the right of a column title (e.g. a total)
 * @param {number|string|'auto'} columnWidth   'auto' (default): columns share the board's width, at least
 *                                     12rem each (the board scrolls sideways below that); or a fixed width
 * @param {number|string} height         max height of the card lists (they scroll); default none
 * @param {boolean} disabled             no dragging
 * @param {object} locale                texts, incl. screen reader announcements
 */
export default function KanbanBoard({
  columns = [],
  items: itemsProp,
  defaultItems = [],
  onChange,
  canMove,
  rowKey = 'key',
  columnField = 'column',
  itemRender,
  onItemClick,
  columnExtra,
  columnWidth = 'auto',
  height,
  disabled = false,
  locale: localeProp,
  className,
}) {
  const locale = { ...DEFAULT_LOCALE, ...localeProp };
  const [items, setItems] = useControlled(itemsProp, defaultItems);
  const list = items ?? [];
  const opts = { rowKey, field: columnField };
  const [drag, setDrag] = useState(null); // { key, x, y, dx, dy, width, height, over: { column, index } | null }
  const [held, setHeld] = useState(null); // keyboard: { key, snapshot }
  const [announce, setAnnounce] = useState('');
  const boardRef = useRef(null);
  const press = useRef(null);
  const dragRef = useRef(null); // latest drag state for the pointer-up handler
  dragRef.current = drag;

  const titleOfColumn = (k) => columns.find((c) => c.key === k)?.title ?? String(k);
  const titleOfItem = (it) => (typeof it?.title === 'string' ? it.title : String(it?.[rowKey] ?? ''));

  const commit = (key, to, index, { quiet = false } = {}) => {
    const item = list.find((it) => it[rowKey] === key);
    if (!item) return false;
    const from = item[columnField];
    if (canMove && from !== to && canMove(item, from, to) === false) return false;
    const next = moveItem(list, key, to, index, opts);
    setItems(next);
    onChange?.(next, { item: next.find((it) => it[rowKey] === key), from, to, index });
    if (!quiet) setAnnounce(locale.moved(titleOfItem(item), titleOfColumn(to), index + 1));
    return true;
  };

  // ---- pointer dragging (mouse, touch and pen) ----
  const targetAt = (x, y, key) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-kanban-column]');
    if (!el || !boardRef.current?.contains(el)) return null;
    const column = columns.find((c) => String(c.key) === el.dataset.kanbanColumn)?.key;
    if (column === undefined) return null;
    const cards = [...el.querySelectorAll('[data-kanban-card]')].filter((c) => c.dataset.kanbanCard !== String(key));
    const index = cards.filter((c) => {
      const r = c.getBoundingClientRect();
      return r.top + r.height / 2 < y;
    }).length;
    return { column, index };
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
      if (d?.over) commit(d.key, d.over.column, d.over.index);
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
        height: p.rect.height,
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

  // ---- keyboard moving ----
  const onKeyDown = (e, item) => {
    const key = item[rowKey];
    if (disabled) return;
    if (!held) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setHeld({ key, snapshot: list });
        setAnnounce(locale.grabbed(titleOfItem(item), titleOfColumn(item[columnField])));
      }
      return;
    }
    if (held.key !== key) return;
    const pos = positionOf(list, key, opts);
    const colIndex = columns.findIndex((c) => c.key === pos.column);
    let moved = false;
    if (e.key === 'ArrowUp' && pos.index > 0) moved = commit(key, pos.column, pos.index - 1);
    else if (e.key === 'ArrowDown' && pos.index < itemsOf(list, pos.column, columnField).length - 1) moved = commit(key, pos.column, pos.index + 1);
    else if (e.key === 'ArrowLeft' && colIndex > 0) moved = commit(key, columns[colIndex - 1].key, Number.MAX_SAFE_INTEGER);
    else if (e.key === 'ArrowRight' && colIndex < columns.length - 1) moved = commit(key, columns[colIndex + 1].key, Number.MAX_SAFE_INTEGER);
    else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setHeld(null);
      setAnnounce(locale.dropped(titleOfItem(item), titleOfColumn(pos.column)));
      return;
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setItems(held.snapshot);
      onChange?.(held.snapshot, { item, from: pos.column, to: positionOf(held.snapshot, key, opts)?.column, index: positionOf(held.snapshot, key, opts)?.index });
      setHeld(null);
      setAnnounce(locale.cancelled(titleOfItem(item)));
      return;
    }
    if (e.key.startsWith('Arrow')) e.preventDefault();
    // the card re-mounts in its new column: keep the focus on it
    if (moved) requestAnimationFrame(() => boardRef.current?.querySelector(`[data-kanban-card="${CSS.escape(String(key))}"]`)?.focus());
  };

  const dragged = drag && list.find((it) => it[rowKey] === drag.key);
  const card = (item) =>
    itemRender ? (
      itemRender(item)
    ) : (
      <>
        <div className="font-medium">{item.title}</div>
        {item.description && <div className="mt-1 text-ink/60 dark:text-ink-dark/60">{item.description}</div>}
      </>
    );
  const dropLine = <div aria-hidden="true" className="h-0.5 shrink-0 rounded-full bg-primary" />;

  return (
    <div ref={boardRef} className={cx('flex gap-4 overflow-x-auto pb-2 [scrollbar-width:thin]', className)}>
      {columns.map((col) => {
        const colItems = itemsOf(list, col.key, columnField);
        const over = drag?.over?.column === col.key;
        const count = colItems.length;
        const tooMany = col.limit !== undefined && count > col.limit;
        let shown = 0; // index among the cards other than the dragged one, for the drop line
        return (
          <section
            key={col.key}
            data-kanban-column={String(col.key)}
            aria-label={typeof col.title === 'string' ? col.title : undefined}
            className={cx(
              'flex flex-col rounded-lg bg-page p-2 transition-colors dark:bg-white/5',
              columnWidth === 'auto' ? 'min-w-48 flex-1 basis-0' : 'shrink-0',
              over && 'ring-2 ring-primary/30'
            )}
            style={columnWidth === 'auto' ? undefined : { width: columnWidth }}
          >
            <header className="flex items-center gap-2 px-1.5 pt-1 pb-2.5">
              {col.color && <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: colorVar(col.color) }} />}
              <span className="min-w-0 truncate text-sm font-semibold">{col.title}</span>
              <span
                className={cx(
                  'rounded-full px-1.5 text-xs font-medium tabular-nums',
                  tooMany ? 'bg-danger/10 text-danger dark:text-danger-light' : 'bg-black/5 text-ink/60 dark:bg-white/10 dark:text-ink-dark/60'
                )}
              >
                {col.limit !== undefined ? `${count}/${col.limit}` : count}
              </span>
              {columnExtra && <span className="ml-auto shrink-0 text-xs text-ink/55 dark:text-ink-dark/55">{columnExtra(col, colItems)}</span>}
            </header>
            <div className="flex min-h-16 flex-col gap-2 overflow-y-auto px-0.5 pb-0.5 [scrollbar-width:thin]" style={height ? { maxHeight: height } : undefined}>
              {colItems.map((item) => {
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
                    tabIndex={0}
                    role="button"
                    aria-roledescription="draggable card"
                    aria-pressed={isHeld || undefined}
                    onPointerDown={(e) => onPointerDown(e, item)}
                    onKeyDown={(e) => onKeyDown(e, item)}
                    className={cx(
                      'rounded-md bg-surface p-3 text-sm shadow-xs ring-1 ring-black/5 outline-none select-none dark:bg-surface-dark dark:ring-white/10',
                      'focus-visible:ring-2 focus-visible:ring-primary',
                      disabled ? 'cursor-default' : 'cursor-grab touch-none',
                      isDragged && 'opacity-40',
                      isHeld && 'ring-2 ring-primary shadow-md'
                    )}
                  >
                    {card(item)}
                  </div>,
                ];
              })}
              {over && drag.over.index >= shown && dropLine}
              {count === 0 && !over && <div className="py-4 text-center text-xs text-ink/40 dark:text-ink-dark/40">{locale.empty}</div>}
            </div>
          </section>
        );
      })}

      {dragged &&
        createPortal(
          // the card under the pointer while dragging
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-[1050] rotate-2 rounded-md bg-surface p-3 text-sm text-ink shadow-xl ring-1 ring-black/10 dark:bg-surface-dark dark:text-ink-dark dark:ring-white/15"
            style={{ left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.width }}
          >
            {card(dragged)}
          </div>,
          document.body
        )}
      <div aria-live="assertive" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
