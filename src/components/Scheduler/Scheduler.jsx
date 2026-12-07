import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.jsx';
import { useControlled } from '../Form/context.js';
import Radio from '../Radio/Radio.jsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import { slots as partSlots, useComponentProps } from '../ConfigProvider/componentProps.js';
import {
  buildSlots,
  busySlots,
  dayKey,
  eventsIn,
  firstFreeSlot,
  maxColumns,
  mergeBusy,
  moveCell,
  normalizeEvents,
  overlapColumns,
  share,
  slotRange,
  startOfDay,
  stepDate,
  timeKey,
  toDate,
  toLocalISO,
  visibleDays,
} from '@klaveriuzent/essential-ui-core/Scheduler/schedulerUtils.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight };

const DEFAULT_LOCALE = {
  today: 'Today',
  day: 'Day',
  week: 'Week',
  view: 'View',
  prevDay: 'Previous day',
  nextDay: 'Next day',
  prevWeek: 'Previous week',
  nextWeek: 'Next week',
  resource: 'Resource',
  free: 'free',
  busy: 'booked',
  events: (n) => `${n} ${n === 1 ? 'booking' : 'bookings'}`,
  noResources: 'No resources',
  status: {
    tentative: 'Tentative',
    pending: 'Pending',
    confirmed: 'Confirmed',
    cancelled: 'Cancelled',
  },
};

// Full class strings so Tailwind finds them; the same names as Calendar's event colors.
const COLORS = {
  primary: 'border-primary bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light',
  success: 'border-success bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light',
  warning: 'border-warning bg-warning/15 text-amber-700 dark:bg-warning/20 dark:text-warning',
  danger: 'border-danger bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light',
  info: 'border-info bg-info/15 text-cyan-700 dark:bg-info/20 dark:text-info',
  default: 'border-ink/40 bg-black/[0.05] text-ink dark:border-ink-dark/40 dark:bg-white/10 dark:text-ink-dark',
};
const STRIP = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  default: 'bg-ink/40 dark:bg-ink-dark/40',
};

const HEAD_DAY = 32;
const HEAD_WEEK = 44;
const GROUP_H = 28;
const ROW_MIN = 56;
const COL = 'var(--sch-col)';

/** Colors of an event: theme class, or an inline style for a CSS color. */
function eventLook(color) {
  if (color && !COLORS[color])
    return {
      className: 'text-white border-black/20',
      style: { background: color },
    };
  return { className: COLORS[color ?? 'primary'] };
}

/**
 * Hour-by-hour schedule of resources (meeting rooms, vehicles, equipment, people) for a day or a
 * week. Day view: resources down, time across, overlapping events stacked in lanes. Week view:
 * resources down, days across, each cell lists that day's events with a busy strip.
 *
 * @param {{ key, title, description?, group? }[]} resources
 * @param {{ key, resource, start, end, title, color?, status? }[]} events   start / end: Date or
 *        'YYYY-MM-DDTHH:mm' (local); color: primary, success, warning, danger, info, default, or a CSS color
 * @param {'day'|'week'} view / defaultView,  onViewChange,  views (switch shown when more than one)
 * @param {string|Date} date / defaultDate,  onDateChange(date: 'YYYY-MM-DD')
 * @param {number} startHour / endHour / slotMinutes   working window and slot size (8, 17, 30)
 * @param {(slot: { resource, start, end, date }) => void} onSlotClick   start / end: 'YYYY-MM-DDTHH:mm'
 * @param {(event) => void} onEventClick
 * @param {(slot) => boolean} slotDisabled
 * @param {(event, info) => ReactNode} eventRender
 * @param {(resource) => ReactNode} resourceRender   own content of a resource's row header
 * @param {(slot: { resource, start, end, date, view, disabled }) => string} slotClassName   extra classes per
 *        slot (day view) or day cell (week view), e.g. to tint lunch breaks
 * @param {Date|string|false} now   the "now" line (default: the current time)
 * @param {object} classNames / styles   class / style per part: root, toolbar, title, body, header, header-cell,
 *        group, row, resource, slot, event, now, empty (parts carry data-slot="scheduler-<part>")
 * Defaults for every Scheduler can come from <ConfigProvider components={{ Scheduler: {...} }}>.
 */
export default function Scheduler(props) {
  const {
  resources = [],
  events = [],
  view: viewProp,
  defaultView = 'day',
  onViewChange,
  views = ['day', 'week'],
  date: dateProp,
  defaultDate,
  onDateChange,
  startHour = 8,
  endHour = 17,
  slotMinutes = 30,
  weekStartsOn = 1,
  weekDays = 7,
  onSlotClick,
  onEventClick,
  selectable = true,
  slotDisabled,
  eventRender,
  resourceRender,
  slotClassName,
  now: nowProp,
  toolbar = true,
  title: titleProp,
  extra,
  slotWidth = 40,
  laneHeight = 44,
  dayWidth = 150,
  resourceWidth = 200,
  height,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Scheduler', props);
  const part = partSlots('scheduler', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Scheduler', DEFAULT_LOCALE, localeProp);
  const { lang } = useFormatLocale();
  const [view, setView] = useControlled(viewProp, defaultView);
  const [innerDate, setInnerDate] = useState(() => dayKey(toDate(defaultDate) ?? new Date()));
  const date = dateProp != null && toDate(dateProp) ? dayKey(toDate(dateProp)) : innerDate;
  const changeDate = (d) => {
    const k = dayKey(d);
    if (dateProp == null) setInnerDate(k);
    onDateChange?.(k);
  };

  // the current time, refreshed every minute for the now line
  const [clock, setClock] = useState(() => new Date());
  useEffect(() => {
    if (nowProp !== undefined) return undefined;
    const id = setInterval(() => setClock(new Date()), 60e3);
    return () => clearInterval(id);
  }, [nowProp]);
  const now = nowProp === false ? null : nowProp != null ? toDate(nowProp) : clock;
  const todayKey = dayKey(now ?? clock);

  const days = useMemo(() => visibleDays(date, view, { weekStartsOn, weekDays }), [date, view, weekStartsOn, weekDays]);
  const slots = useMemo(() => buildSlots(startHour, endHour, slotMinutes), [startHour, endHour, slotMinutes]);
  const list = useMemo(() => normalizeEvents(events), [events]);
  const totalMin = slots.length * slotMinutes;

  // resources in group order, with a header row per group
  const rows = useMemo(() => {
    const order = [];
    const byGroup = new Map();
    for (const r of resources) {
      const g = r.group ?? null;
      if (!byGroup.has(g)) {
        byGroup.set(g, []);
        order.push(g);
      }
      byGroup.get(g).push(r);
    }
    const out = [];
    let index = 0;
    for (const g of order) {
      if (g != null) out.push({ type: 'group', name: g });
      for (const r of byGroup.get(g)) out.push({ type: 'resource', resource: r, index: index++ });
    }
    return out;
  }, [resources]);
  const resourceRows = rows.filter((r) => r.type === 'resource');

  const fmt = (d, opts) => new Intl.DateTimeFormat(locale.lang ?? lang ?? 'en-US', opts).format(d);
  const longDay = (d) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const timeLabel = (s, e) => {
    const sameDay = dayKey(s) === dayKey(e) || (e - startOfDay(e) === 0 && e - s <= 864e5);
    return sameDay ? `${timeKey(s)}–${timeKey(e)}` : `${fmt(s, { day: 'numeric', month: 'short' })} ${timeKey(s)} – ${fmt(e, { day: 'numeric', month: 'short' })} ${timeKey(e)}`;
  };
  const resourceTitle = (key) => resources.find((r) => r.key === key)?.title ?? key;
  const eventLabel = (e) => {
    const status = e.status ? (locale.status?.[e.status] ?? e.status) : null;
    return [e.title, resourceTitle(e.resource), `${fmt(e._s, { weekday: 'long', day: 'numeric', month: 'long' })} ${timeLabel(e._s, e._e)}`, status].filter(Boolean).join(', ');
  };
  const slotInfo = (resource, s, e) => ({
    resource,
    start: toLocalISO(s),
    end: toLocalISO(e),
    date: dayKey(s),
  });
  const isDisabled = (resource, s, e) => !!slotDisabled?.(slotInfo(resource, s, e));

  // ---- keyboard: one tab stop in the grid, arrows move (rows = resources, columns = slots or days)
  const cols = view === 'week' ? days.length : slots.length;
  const [cursor, setCursor] = useState([0, 0]);
  const [keyboard, setKeyboard] = useState(false);
  const [sel, setSel] = useState(null); // { row, from, to } slots picked by drag or Shift+arrows (day view)
  const drag = useRef(null);
  const gridRef = useRef(null);
  const scrollRef = useRef(null);
  const cur = [Math.min(cursor[0], Math.max(0, resourceRows.length - 1)), Math.min(cursor[1], Math.max(0, cols - 1))];

  useEffect(() => {
    if (!keyboard) return;
    const el = gridRef.current?.querySelector(`[data-cell="${cur[0]}-${cur[1]}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    // keep the cell clear of the sticky resource column
    const pane = scrollRef.current;
    const colW = gridRef.current.querySelector('[data-col-head]')?.offsetWidth ?? 0;
    if (pane) {
      if (el.offsetLeft - pane.scrollLeft < colW) pane.scrollLeft = el.offsetLeft - colW;
      else if (el.offsetLeft + el.offsetWidth > pane.scrollLeft + pane.clientWidth) pane.scrollLeft = el.offsetLeft + el.offsetWidth - pane.clientWidth;
    }
    el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, keyboard, view]);

  // day view: open at "now" (or the start of the day)
  useLayoutEffect(() => {
    const pane = scrollRef.current;
    if (!pane || view !== 'day') return;
    const colW = gridRef.current?.querySelector('[data-col-head]')?.offsetWidth ?? 0;
    const track = pane.scrollWidth - colW;
    const from = new Date(days[0].getFullYear(), days[0].getMonth(), days[0].getDate(), startHour);
    const at = now && dayKey(now) === date ? share(now, from, totalMin) : 0;
    pane.scrollLeft = at > 0 && at < 1 ? Math.max(0, at * track - (pane.clientWidth - colW) / 3) : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, view]);

  // finish a drag anywhere on the page
  useEffect(() => {
    const up = () => {
      const d = drag.current;
      drag.current = null;
      if (!d || d.from === d.to) return;
      const [s, e] = slotRange(days[0], d.from, d.to, startHour, slotMinutes);
      setSel(null);
      if (!isDisabled(d.resource, s, e)) onSlotClick?.(slotInfo(d.resource, s, e));
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  });

  const activate = (row, col) => {
    const r = resourceRows[row]?.resource;
    if (!r) return;
    if (view === 'week') {
      const day = days[col];
      const pick = freeSlotOf(r.key, day);
      if (pick) onSlotClick?.(slotInfo(r.key, pick[0], pick[1]));
      return;
    }
    const range = sel && sel.row === row ? [sel.from, sel.to] : [col, col];
    const [s, e] = slotRange(days[0], range[0], range[1], startHour, slotMinutes);
    if (isDisabled(r.key, s, e)) return;
    setSel(null);
    onSlotClick?.(slotInfo(r.key, s, e));
  };

  const onGridKey = (e) => {
    if (!resourceRows.length) return;
    if (e.target.closest('[data-event]')) return; // keys on an event button are its own
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate(cur[0], cur[1]);
      return;
    }
    if (e.key === 'Escape' && sel) {
      setSel(null);
      return;
    }
    const next = moveCell(cur, e.key, resourceRows.length, cols, e.ctrlKey || e.metaKey);
    if (!next) return;
    e.preventDefault();
    if (view === 'day' && e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && selectable) {
      setSel((s) => (s && s.row === cur[0] ? { ...s, to: next[1] } : { row: cur[0], from: cur[1], to: next[1] }));
    } else setSel(null);
    setKeyboard(true);
    setCursor(next);
  };

  // free slot to book from a week cell: first free (and allowed) slot, after now on today
  function freeSlotOf(resource, day) {
    const from = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour);
    const parts = eventsIn(list, resource, from, new Date(from.getTime() + totalMin * 6e4));
    const after = now && dayKey(now) === dayKey(day) ? now : null;
    const i = firstFreeSlot(parts, slots, day, slotMinutes, after, (a, b) => isDisabled(resource, a, b));
    return i < 0 ? null : slotRange(day, i, i, startHour, slotMinutes);
  }

  // ---- toolbar
  const step = (dir) => changeDate(stepDate(date, view, dir, now ?? new Date()));
  const showsToday = days.some((d) => dayKey(d) === todayKey);
  const title =
    titleProp ?? (view === 'week' ? `${fmt(days[0], { day: 'numeric', month: 'short' })} – ${fmt(days[days.length - 1], { day: 'numeric', month: 'short', year: 'numeric' })}` : longDay(days[0]));
  const iconBtn = 'size-8 justify-center p-0';
  const bar = toolbar && (
    <div {...part('toolbar', 'flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 dark:border-line-dark')}>
      <div className="flex items-center gap-1">
        <Button type="text" size="small" className={iconBtn} icon={<ChevronLeft />} onClick={() => step(-1)} aria-label={view === 'week' ? locale.prevWeek : locale.prevDay} />
        <Button size="small" onClick={() => step(0)} disabled={showsToday}>
          {locale.today}
        </Button>
        <Button type="text" size="small" className={iconBtn} icon={<ChevronRight />} onClick={() => step(1)} aria-label={view === 'week' ? locale.nextWeek : locale.nextDay} />
      </div>
      <h3 {...part('title', 'min-w-0 text-base font-semibold')} aria-live="polite">
        {title}
      </h3>
      {(extra || views.length > 1) && (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {extra}
          {views.length > 1 && (
            <Radio.Group
              optionType="button"
              size="small"
              value={view}
              aria-label={locale.view}
              onChange={(e) => {
                setView(e.target.value);
                setSel(null);
                onViewChange?.(e.target.value);
              }}
              options={views.map((v) => ({ label: locale[v] ?? v, value: v }))}
            />
          )}
        </div>
      )}
    </div>
  );

  // ---- shared pieces
  const headCell = 'sticky left-0 z-10 border-r border-line bg-surface dark:border-line-dark dark:bg-surface-dark';
  // part props once per render, not per slot / event
  const resourceProps = part('resource', cx(headCell, 'flex min-w-0 flex-col justify-center border-b px-3 py-1.5'));
  const headerProps = part('header', 'sticky top-0 z-20 grid border-b border-line bg-surface dark:border-line-dark dark:bg-surface-dark');
  const cornerProps = part('header-cell', cx(headCell, 'flex items-center px-3 text-xs font-medium text-ink/65 dark:text-ink-dark/65'));
  const rowProps = part('row', 'grid');
  const groupProps = part(
    'group',
    'col-span-2 border-b border-line bg-black/[0.03] px-3 py-1 text-xs font-semibold tracking-wide text-ink/65 uppercase dark:border-line-dark dark:bg-white/[0.04] dark:text-ink-dark/65'
  );
  const slotUser = classNames?.slot;
  const slotStyle = styles?.slot;
  const eventUser = classNames?.event;
  const eventStyle = styles?.event;
  const headerCellUser = classNames?.['header-cell'];
  const headerCellStyle = styles?.['header-cell'];
  /** classes of a slot / day cell: defaults, then classNames.slot, then slotClassName(slot) */
  const slotCls = (base, info) => (slotUser || slotClassName ? tw(base, slotUser, slotClassName?.(info)) : base);
  const resourceHead = (r) => (
    <div role="rowheader" {...resourceProps}>
      {resourceRender ? (
        resourceRender(r)
      ) : (
        <>
          <span className="truncate text-sm font-medium" title={r.title}>
            {r.title}
          </span>
          {r.description && (
            <span className="truncate text-xs text-ink/65 dark:text-ink-dark/65" title={typeof r.description === 'string' ? r.description : undefined}>
              {r.description}
            </span>
          )}
        </>
      )}
    </div>
  );
  const groupRow = (name, key) => (
    <div
      key={key}
      role="row"
      className="grid"
      style={{
        gridTemplateColumns: `${COL} 1fr`,
        height: view === 'day' ? GROUP_H : undefined,
      }}
    >
      <div role="rowheader" aria-colspan={cols + 1} {...groupProps}>
        <span className="sticky left-3">{name}</span>
      </div>
    </div>
  );

  const eventBody = (item, info) => {
    const e = item.event ?? item;
    const custom = eventRender?.(e, info);
    if (custom != null) return custom;
    return (
      <>
        <span className="block truncate font-semibold tabular-nums">
          {item.clippedStart ? '‹ ' : ''}
          {timeLabel(e._s, e._e)}
          {item.clippedEnd ? ' ›' : ''}
        </span>
        <span className="block truncate">{e.title}</span>
      </>
    );
  };

  const eventEl = (item, info, extraClass, styleObj) => {
    const e = item.event;
    const look = eventLook(e.color);
    const Tag = onEventClick ? 'button' : 'div';
    return (
      <Tag
        key={e.key ?? `${e.resource}-${e._s.getTime()}-${e.title}`}
        data-event=""
        type={onEventClick ? 'button' : undefined}
        title={eventLabel(e)}
        onClick={
          onEventClick &&
          ((ev) => {
            ev.stopPropagation();
            onEventClick(e);
          })
        }
        onPointerDown={(ev) => ev.stopPropagation()}
        data-slot="scheduler-event"
        className={tw(cx(
          'overflow-hidden border-l-[3px] px-1.5 py-1 text-left text-xs leading-tight outline-none',
          look.className,
          e.status === 'tentative' || e.status === 'pending' ? 'border-y border-r border-dashed' : '',
          e.status === 'cancelled' && 'line-through',
          onEventClick &&
            'cursor-pointer hover:brightness-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 dark:hover:brightness-125 dark:focus-visible:ring-offset-surface-dark',
          extraClass,
        ), eventUser)}
        style={{ ...look.style, ...styleObj, ...eventStyle }}
      >
        <span className="sr-only">{eventLabel(e)}</span>
        <span aria-hidden="true" className="block min-w-0">
          {eventBody(item, info)}
        </span>
      </Tag>
    );
  };

  // ---- day view
  const day = days[0];
  const winStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), startHour);
  const winEnd = new Date(winStart.getTime() + totalMin * 6e4);
  const dayRows = useMemo(() => {
    if (view !== 'day') return [];
    let top = 0;
    return rows.map((row) => {
      if (row.type === 'group') {
        const out = { ...row, top, h: GROUP_H };
        top += GROUP_H;
        return out;
      }
      const parts = eventsIn(list, row.resource.key, winStart, winEnd);
      const laid = overlapColumns(parts);
      const lanes = maxColumns(laid);
      const h = Math.max(ROW_MIN, lanes * laneHeight + 8);
      const out = {
        ...row,
        top,
        h,
        laid,
        parts,
        busy: busySlots(parts, slots, day, slotMinutes),
      };
      top += h;
      return out;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, rows, list, date, startHour, slotMinutes, totalMin, slots, laneHeight]);

  const nowShare = now && dayKey(now) === date ? share(now, winStart, totalMin) : -1;

  const renderDay = () => {
    const template = `${COL} repeat(${slots.length}, minmax(0, 1fr))`;
    return (
      <div className="relative" style={{ minWidth: `calc(${COL} + ${slots.length * slotWidth}px)` }}>
        <div ref={gridRef} role="grid" aria-label={ariaLabel ?? title} aria-rowcount={resourceRows.length + 1} aria-colcount={slots.length + 1} onKeyDown={onGridKey} onBlur={() => setKeyboard(false)}>
          <div role="row" {...headerProps} style={{ gridTemplateColumns: template, height: HEAD_DAY, ...headerProps.style }}>
            <div role="columnheader" data-col-head="" {...cornerProps}>
              {locale.resource}
            </div>
            {slots.map((s) => (
              <div
                key={s.index}
                role="columnheader"
                aria-label={s.label}
                data-slot="scheduler-header-cell"
                className={tw(cx('relative flex items-center text-xs text-ink/65 tabular-nums dark:text-ink-dark/65', s.hourStart && s.index > 0 && 'border-l border-line dark:border-line-dark'), headerCellUser)}
                style={headerCellStyle}
              >
                {s.hourStart || slotMinutes >= 60 ? <span className="pl-1">{s.label}</span> : null}
              </div>
            ))}
          </div>
          {dayRows.map((row) => {
            if (row.type === 'group') return groupRow(row.name, `g-${row.name}`);
            const r = row.resource;
            return (
              <div key={r.key} role="row" {...rowProps} style={{ gridTemplateColumns: template, height: row.h, ...rowProps.style }}>
                {resourceHead(r)}
                {slots.map((s) => {
                  const [a, b] = slotRange(day, s.index, s.index, startHour, slotMinutes);
                  const disabled = isDisabled(r.key, a, b);
                  const info = slotClassName ? { ...slotInfo(r.key, a, b), view: 'day', disabled } : null;
                  const focused = cur[0] === row.index && cur[1] === s.index;
                  const inSel = sel && sel.row === row.index && s.index >= Math.min(sel.from, sel.to) && s.index <= Math.max(sel.from, sel.to);
                  const busyTitles = row.busy.has(s.index) ? row.parts.filter((p) => p.start < b && p.end > a).map((p) => p.event.title) : [];
                  return (
                    <div
                      key={s.index}
                      role="gridcell"
                      data-cell={`${row.index}-${s.index}`}
                      tabIndex={focused ? 0 : -1}
                      aria-disabled={disabled || undefined}
                      aria-selected={inSel ? true : undefined}
                      aria-label={`${r.title}, ${timeKey(a)}–${timeKey(b)}, ${busyTitles.length ? `${locale.busy}: ${busyTitles.join(', ')}` : locale.free}`}
                      onPointerDown={(ev) => {
                        if (!selectable || disabled || ev.button !== 0 || ev.pointerType !== 'mouse') return;
                        drag.current = {
                          resource: r.key,
                          row: row.index,
                          from: s.index,
                          to: s.index,
                        };
                        setSel({ row: row.index, from: s.index, to: s.index });
                      }}
                      onPointerEnter={() => {
                        const d = drag.current;
                        if (!d || d.row !== row.index) return;
                        d.to = s.index;
                        setSel({ row: row.index, from: d.from, to: s.index });
                      }}
                      onClick={() => {
                        setCursor([row.index, s.index]);
                        setKeyboard(false);
                        if (!disabled) {
                          setSel(null);
                          onSlotClick?.(slotInfo(r.key, a, b));
                        }
                      }}
                      data-slot="scheduler-slot"
                      className={slotCls(
                        cx(
                          'border-b border-line outline-none focus-visible:relative focus-visible:z-[6] focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset dark:border-line-dark',
                          s.index > 0 && (s.hourStart ? 'border-l' : 'border-l border-l-line/50 dark:border-l-line-dark/50'),
                          disabled ? 'cursor-not-allowed bg-black/[0.035] dark:bg-white/[0.04]' : 'cursor-pointer hover:bg-primary/[0.07] dark:hover:bg-primary/15',
                          inSel && 'bg-primary/15 dark:bg-primary/25',
                        ),
                        info
                      )}
                      style={slotStyle}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* events on top of the slots; the sticky resource column (z-10) covers them when scrolled */}
        <div className="pointer-events-none absolute right-0 bottom-0 z-[5]" style={{ left: COL, top: HEAD_DAY }}>
          {dayRows.map((row) =>
            row.type === 'resource'
              ? row.laid.map((item) => {
                  const left = share(item.start, winStart, totalMin);
                  const width = Math.max(share(item.end, winStart, totalMin) - left, 0.004);
                  const inner = row.h - 8;
                  const h = inner / item.cols;
                  return eventEl(
                    item,
                    {
                      view: 'day',
                      resource: row.resource,
                      start: item.start,
                      end: item.end,
                    },
                    cx('pointer-events-auto absolute rounded-md shadow-sm', item.clippedStart && 'rounded-l-none', item.clippedEnd && 'rounded-r-none'),
                    {
                      left: `calc(${left * 100}% + 2px)`,
                      width: `calc(${width * 100}% - 4px)`,
                      top: row.top + 4 + item.col * h,
                      height: h - 3,
                    },
                  );
                })
              : null,
          )}
          {nowShare >= 0 && nowShare <= 1 && (
            <div aria-hidden="true" {...part('now', 'absolute top-0 bottom-0 w-0.5 -translate-x-px bg-danger', { left: `${nowShare * 100}%` })}>
              <span className="absolute -top-1 -left-[3px] size-2 rounded-full bg-danger" />
            </div>
          )}
        </div>
      </div>
    );
  };

  // ---- week view
  const renderWeek = () => {
    const template = `${COL} repeat(${days.length}, minmax(0, 1fr))`;
    return (
      <div style={{ minWidth: `calc(${COL} + ${days.length * dayWidth}px)` }}>
        <div ref={gridRef} role="grid" aria-label={ariaLabel ?? title} aria-rowcount={resourceRows.length + 1} aria-colcount={days.length + 1} onKeyDown={onGridKey} onBlur={() => setKeyboard(false)}>
          <div role="row" {...headerProps} style={{ gridTemplateColumns: template, height: HEAD_WEEK, ...headerProps.style }}>
            <div role="columnheader" data-col-head="" {...cornerProps}>
              {locale.resource}
            </div>
            {days.map((d) => {
              const isToday = dayKey(d) === todayKey;
              return (
                <div
                  key={dayKey(d)}
                  role="columnheader"
                  aria-label={longDay(d)}
                  data-slot="scheduler-header-cell"
                  className={tw(cx('flex flex-col justify-center border-l border-line px-2 leading-tight dark:border-line-dark', isToday ? 'text-primary-strong dark:text-primary-light' : ''), headerCellUser)}
                  style={headerCellStyle}
                >
                  <span className={cx('text-xs', !isToday && 'text-ink/65 dark:text-ink-dark/65')}>{fmt(d, { weekday: 'short' })}</span>
                  <span className="text-sm font-semibold">{fmt(d, { day: 'numeric', month: 'short' })}</span>
                </div>
              );
            })}
          </div>
          {rows.map((row) => {
            if (row.type === 'group') return groupRow(row.name, `g-${row.name}`);
            const r = row.resource;
            return (
              <div key={r.key} role="row" {...rowProps} style={{ gridTemplateColumns: template, ...rowProps.style }}>
                {resourceHead(r)}
                {days.map((d, col) => {
                  const [from, to] = [new Date(d.getFullYear(), d.getMonth(), d.getDate()), new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)];
                  const items = eventsIn(list, r.key, from, to);
                  const ws = new Date(d.getFullYear(), d.getMonth(), d.getDate(), startHour);
                  const strip = mergeBusy(
                    items
                      .map((p) => ({
                        start: new Date(Math.max(p.start, ws)),
                        end: new Date(Math.min(p.end, ws.getTime() + totalMin * 6e4)),
                      }))
                      .filter((p) => p.end > p.start),
                  );
                  const pick = freeSlotOf(r.key, d);
                  const focused = cur[0] === row.index && cur[1] === col;
                  const isToday = dayKey(d) === todayKey;
                  const nowAt = isToday && now ? share(now, ws, totalMin) : -1;
                  return (
                    <div
                      key={col}
                      role="gridcell"
                      data-cell={`${row.index}-${col}`}
                      tabIndex={focused ? 0 : -1}
                      aria-disabled={!pick || undefined}
                      aria-label={`${r.title}, ${longDay(d)}, ${items.length ? locale.events(items.length) : locale.free}`}
                      onClick={() => {
                        setCursor([row.index, col]);
                        setKeyboard(false);
                        if (pick) onSlotClick?.(slotInfo(r.key, pick[0], pick[1]));
                      }}
                      data-slot="scheduler-slot"
                      className={slotCls(
                        cx(
                          'group/cell flex min-h-20 min-w-0 flex-col gap-1 border-b border-l border-line p-1 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset dark:border-line-dark',
                          isToday && 'bg-primary/[0.04] dark:bg-primary/[0.08]',
                          pick ? 'cursor-pointer hover:bg-primary/[0.06] dark:hover:bg-primary/15' : 'cursor-not-allowed bg-black/[0.035] dark:bg-white/[0.04]',
                        ),
                        slotClassName ? { resource: r.key, start: toLocalISO(from), end: toLocalISO(to), date: dayKey(d), view: 'week', disabled: !pick } : null
                      )}
                      style={slotStyle}
                    >
                      {/* busy strip of the working hours */}
                      <div aria-hidden="true" className="relative h-1.5 shrink-0 overflow-hidden rounded-full bg-success/25 dark:bg-success/30">
                        {strip.map((p, i) => {
                          const l = share(p.start, ws, totalMin);
                          return (
                            <span
                              key={i}
                              className={cx('absolute inset-y-0', STRIP.primary)}
                              style={{
                                left: `${l * 100}%`,
                                width: `${(share(p.end, ws, totalMin) - l) * 100}%`,
                              }}
                            />
                          );
                        })}
                        {nowAt > 0 && nowAt < 1 && <span className="absolute inset-y-0 w-0.5 bg-danger" style={{ left: `${nowAt * 100}%` }} />}
                      </div>
                      {items.map((item) =>
                        eventEl(
                          item,
                          {
                            view: 'week',
                            resource: r,
                            start: item.start,
                            end: item.end,
                          },
                          'block w-full rounded',
                        ),
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      {...rest}
      {...part('root', 'overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark', {
        '--sch-col': `min(${resourceWidth}px, 34vw)`,
      })}
    >
      {bar}
      <div ref={scrollRef} {...part('body', 'relative overflow-auto', { maxHeight: height })}>
        {view === 'week' ? renderWeek() : renderDay()}
      </div>
      {resourceRows.length === 0 && <p {...part('empty', 'px-3 py-6 text-center text-sm text-ink/65 dark:text-ink-dark/65')}>{locale.noResources}</p>}

    </div>
  );
}

