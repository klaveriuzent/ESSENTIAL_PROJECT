import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useControlled } from '../Form/context.ts';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import Radio from '../Radio/Radio.tsx';
import { addMonths, clampDate, inRange, monthKey, monthMatrix, moveDate, moveMonth, parseISO, splitItems, toISO, weekdayOrder } from '@klaveriuzent/essential-ui-core/Calendar/calendarUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, Key, KeyboardEvent, ReactNode } from 'react';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight };

const DEFAULT_LOCALE = {
  today: 'Today',
  month: 'Month',
  year: 'Year',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  prevYear: 'Previous year',
  nextYear: 'Next year',
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  weekdaysNarrow: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  more: (n: number) => `+${n} more`,
  events: (n: number) => `${n} ${n === 1 ? 'event' : 'events'}`,
};

// Full class strings so Tailwind finds them.
const EVENT_COLORS: Partial<Record<string, { chip: string; dot: string }>> & Record<'primary', { chip: string; dot: string }> = {
  primary: { chip: 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light', dot: 'bg-primary' },
  success: { chip: 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light', dot: 'bg-success' },
  warning: { chip: 'bg-warning/15 text-amber-700 dark:bg-warning/20 dark:text-warning', dot: 'bg-warning' },
  danger: { chip: 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light', dot: 'bg-danger' },
  info: { chip: 'bg-info/15 text-cyan-700 dark:bg-info/20 dark:text-info', dot: 'bg-info' },
  default: { chip: 'bg-black/[0.05] text-ink/80 dark:bg-white/10 dark:text-ink-dark/80', dot: 'bg-ink/40 dark:bg-ink-dark/40' },
};

const todayISO = () => toISO(new Date());

/** The built-in look of an event color name (undefined for a CSS color or no color). */
const colorOf = (color: string | undefined) => (color === undefined ? undefined : EVENT_COLORS[color]);

/** Display mode of a Calendar: days of a month, or the 12 months of a year. */
export type CalendarMode = 'month' | 'year';

/** An event shown in its day's cell; other fields pass through to onEventClick. */
export interface CalendarEvent {
  /** Day of the event, 'YYYY-MM-DD' (a longer ISO string is cut to the date) */
  date: string;
  /** Text of the event line */
  title: string;
  /** primary, success, warning, danger, info, default, or a CSS color. @default 'primary' */
  color?: string;
  /** React key of the line; the index without it */
  key?: Key;
}

/** What cellRender / fullCellRender receive about a cell. */
export interface CalendarCellInfo {
  /** 'date' in the month view, 'month' in the year view */
  type: 'date' | 'month';
  date: Date;
  /** The cell is today (or the current month) */
  today: boolean;
  /** The day belongs to the shown month (always true for months) */
  inView: boolean;
  selected: boolean;
}

/** What headerRender receives: the shown date and mode, and functions that run the navigation. */
export interface CalendarHeaderInfo {
  date: string;
  mode: CalendarMode;
  title: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onModeChange: (mode: CalendarMode) => void;
}

/** Parts of a Calendar (data-slot="calendar-<part>"). */
export type CalendarPart = 'root' | 'header' | 'title' | 'grid' | 'weekday' | 'cell' | 'cell-date' | 'cell-content' | 'event';

export interface CalendarProps<E extends CalendarEvent = CalendarEvent>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'onSelect' | 'className' | 'style'>,
    PartProps<CalendarPart> {
  /** Selected date, 'YYYY-MM-DD' */
  value?: string | null;
  /** Selected date, 'YYYY-MM-DD' */
  defaultValue?: string | null;
  /** Selected date changed */
  onChange?: (date: string) => void;
  /** Every pick of a date / month, also the same date */
  onSelect?: (date: string, info: { source: 'date' | 'month' }) => void;
  /** Shown month or mode changed */
  onPanelChange?: (date: string, mode: CalendarMode) => void;
  /** Days of a month, or the 12 months of a year (controlled) */
  mode?: CalendarMode;
  /** Starting mode. @default 'month' */
  defaultMode?: CalendarMode;
  /** Big cells with room for events; false = a small calendar (events become dots). @default true */
  fullscreen?: boolean;
  /** Events per date. color: primary, success, warning, danger, info, default, or a CSS color */
  events?: E[];
  /** Event lines per cell before "+n more" (opens the full list). @default 3 */
  maxEvents?: number;
  /** An event was clicked */
  onEventClick?: { bivarianceHack(event: E): void }['bivarianceHack'];
  /** Extra content in a cell; info.type 'date' or 'month' */
  cellRender?: (date: string, info: CalendarCellInfo) => ReactNode;
  /** Your own content for the whole cell, replacing the built-in day number and events. The cell can still be clicked and picked with the keyboard */
  fullCellRender?: (date: string, info: CalendarCellInfo) => ReactNode;
  /** Your own header, replacing the title, arrows and Month / Year switch. onPrev / onNext / onToday / onModeChange run the navigation */
  headerRender?: (info: CalendarHeaderInfo) => ReactNode;
  /** Dates that cannot be picked */
  disabledDate?: (date: string, d: Date) => boolean;
  /** Earliest and latest selectable date; navigation is limited too */
  validRange?: [string, string];
  /** First day of the week: 0 = Sunday, 1 = Monday. @default 0 */
  firstDayOfWeek?: number;
  /** Texts: today, month, year, months, monthsShort, weekdays, weekdaysNarrow, more(n), events(n), prev/next */
  locale?: ComponentLocaleProp<'Calendar'>;
  /** Grid name for screen readers */
  'aria-label'?: string;
}

/** One event line: a colored chip with the title (or a dot in the small calendar). */
function EventChip<E extends CalendarEvent>({ event, onClick, slot }: { event: E; onClick?: (event: E) => void; slot: Slot<'event'> }) {
  const color = colorOf(event.color) ?? EVENT_COLORS.primary;
  const custom = event.color && !colorOf(event.color) ? { background: event.color, color: '#fff' } : undefined;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={
        onClick &&
        ((e) => {
          e.stopPropagation();
          onClick(event);
        })
      }
      title={event.title}
      {...slot('event', cx('flex w-full min-w-0 items-center gap-1.5 rounded px-1.5 py-0.5 text-left text-xs leading-4', !custom && color.chip, onClick && 'cursor-pointer hover:brightness-95 dark:hover:brightness-125'), custom)}
    >
      <span className="truncate">{event.title}</span>
    </Tag>
  );
}

/**
 * A month (or year) calendar for schedules: delivery dates, invoice due dates, approver leave.
 * Values are 'YYYY-MM-DD' strings, like DatePicker's.
 *
 * @param {string} value / defaultValue      selected date
 * @param {(date: string) => void} onChange   selected date changed
 * @param {(date: string, info: { source: 'date'|'month' }) => void} onSelect   any pick, also the same date
 * @param {(date: string, mode) => void} onPanelChange   shown month / mode changed
 * @param {'month'|'year'} mode / defaultMode   days of a month, or the 12 months of a year
 * @param {boolean} fullscreen     big cells with room for events (default) or a small card
 * @param {{ date, title, color?, key? }[]} events   shown in their day's cell; color: theme name or CSS color
 * @param {number} maxEvents       lines per cell before "+n more" (default 3)
 * @param {(event) => void} onEventClick
 * @param {(date: string, info) => ReactNode} cellRender   extra content in a cell; info.type 'date' | 'month'
 * @param {(date: string, info) => ReactNode} fullCellRender   the whole content of a cell instead of the
 *                                 built-in number and events (the cell itself still selects and takes focus)
 * @param {(info: { date, mode, title, onPrev, onNext, onToday, onModeChange }) => ReactNode} headerRender
 *                                 your own header instead of the built-in title, arrows and Month / Year switch
 * @param {(date: string) => boolean} disabledDate
 * @param {[string, string]} validRange   earliest and latest selectable date
 * @param {number} firstDayOfWeek   0 = Sunday (default), 1 = Monday
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, title, grid, weekday, cell,
 *                                 cell-date (the day number or month name), cell-content (events and
 *                                 cellRender), event
 * Other props (data-*, id, ...) reach the root. Defaults for every Calendar can come from
 * <ConfigProvider components={{ Calendar: {...} }}>.
 */
export default function Calendar<E extends CalendarEvent = CalendarEvent>(props: CalendarProps<E>) {
  const {
    value: valueProp,
    defaultValue,
    onChange,
    onSelect,
    onPanelChange,
    mode: modeProp,
    defaultMode = 'month',
    fullscreen = true,
    events,
    maxEvents = 3,
    onEventClick,
    cellRender,
    disabledDate,
    validRange,
    firstDayOfWeek = 0,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    fullCellRender,
    headerRender,
    'aria-label': ariaLabel,
    ...rest
  } = useComponentProps('Calendar', props);
  const slot = slots('calendar', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Calendar', DEFAULT_LOCALE, localeProp);
  const [value, setValue] = useControlled<string | null>(valueProp, defaultValue ?? null);
  const [mode, setMode] = useControlled<CalendarMode>(modeProp, defaultMode);
  // the highlighted (keyboard) date; the panel shows its month / year (today always parses; new Date() only satisfies the type)
  const [focus, setFocus] = useState(() => clampDate(parseISO(value) ?? parseISO(todayISO()) ?? new Date(), validRange));
  const [keyboard, setKeyboard] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  // a new value from outside shows its month
  useEffect(() => {
    const d = parseISO(value);
    if (d) setFocus(d);
  }, [value]);

  // keyboard moves: focus the new cell once it is rendered
  useEffect(() => {
    if (!keyboard) return;
    const key = mode === 'year' ? monthKey(focus) : toISO(focus);
    gridRef.current?.querySelector<HTMLElement>(`[data-cell="${key}"]`)?.focus({ preventScroll: false });
  }, [focus, mode, keyboard]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, E[]>();
    for (const e of events ?? []) {
      const k = String(e.date).slice(0, 10);
      const list = map.get(k);
      if (list) list.push(e);
      else map.set(k, [e]);
    }
    return map;
  }, [events]);

  const today = todayISO();
  // cells and today always hold a valid date, so parseISO gives a Date here
  const isDisabled = (iso: string) => !inRange(iso, validRange) || !!disabledDate?.(iso, parseISO(iso) as Date);

  const showPanel = (d: Date, nextMode: CalendarMode = mode) => {
    const next = clampDate(d, validRange);
    const changed = monthKey(next) !== monthKey(focus) || nextMode !== mode;
    setFocus(next);
    if (changed) onPanelChange?.(toISO(next), nextMode);
  };

  const pick = (iso: string, source: 'date' | 'month' = 'date') => {
    if (source === 'date' && isDisabled(iso)) return;
    if (source === 'month') {
      // a month in the year view: open that month
      const d = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1);
      setMode('month');
      showPanel(d, 'month');
      onSelect?.(toISO(d), { source });
      return;
    }
    // picked cells always hold a valid date; `focus` only satisfies the type
    const picked = parseISO(iso) ?? focus;
    setFocus(picked);
    if (iso !== value) {
      setValue(iso);
      onChange?.(iso);
    }
    if (monthKey(picked) !== monthKey(focus)) onPanelChange?.(iso, mode);
    onSelect?.(iso, { source });
  };

  const step = (n: number) => showPanel(mode === 'year' ? addMonths(focus, n * 12) : addMonths(focus, n));
  const canStep = (n: number) => {
    if (!validRange) return true;
    const target = mode === 'year' ? String(focus.getFullYear() + n) : monthKey(addMonths(focus, n));
    return inRange(target.length === 4 ? `${target}-${n < 0 ? '12' : '01'}` : target, validRange);
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = mode === 'year' ? moveMonth(focus, e.key) : moveDate(focus, e.key, { firstDay: firstDayOfWeek, shift: e.shiftKey });
    if (next) {
      e.preventDefault();
      setKeyboard(true);
      showPanel(next);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(mode === 'year' ? monthKey(focus) : toISO(focus), mode === 'year' ? 'month' : 'date');
    }
  };

  const title = mode === 'year' ? String(focus.getFullYear()) : `${locale.months[focus.getMonth()]} ${focus.getFullYear()}`;
  const iconBtn = 'size-8 justify-center p-0';

  const changeMode = (m: CalendarMode) => {
    setMode(m);
    onPanelChange?.(toISO(focus), m);
  };
  const header = headerRender ? (
    <div {...slot('header', fullscreen ? 'mb-3' : 'mb-2 px-1')}>
      {headerRender({ date: toISO(focus), mode, title, onPrev: () => step(-1), onNext: () => step(1), onToday: () => pick(today), onModeChange: changeMode })}
    </div>
  ) : (
    <div {...slot('header', cx('flex flex-wrap items-center gap-2', fullscreen ? 'mb-3' : 'mb-2 px-1'))}>
      <h3 {...slot('title', cx('mr-auto font-semibold', fullscreen ? 'text-lg' : 'text-sm'))} aria-live="polite">
        {title}
      </h3>
      <div className="flex items-center gap-1">
        <Button type="text" size="small" className={iconBtn} icon={<ChevronLeft />} disabled={!canStep(-1)} onClick={() => step(-1)} aria-label={mode === 'year' ? locale.prevYear : locale.prevMonth} />
        {fullscreen && (
          <Button size="small" onClick={() => pick(today)} disabled={isDisabled(today)}>
            {locale.today}
          </Button>
        )}
        <Button type="text" size="small" className={iconBtn} icon={<ChevronRight />} disabled={!canStep(1)} onClick={() => step(1)} aria-label={mode === 'year' ? locale.nextYear : locale.nextMonth} />
      </div>
      <Radio.Group
        optionType="button"
        size="small"
        value={mode}
        onChange={(e) => changeMode(e.target.value as CalendarMode)} // the options are the two modes
        options={[
          { label: locale.month, value: 'month' },
          { label: locale.year, value: 'year' },
        ]}
      />
    </div>
  );

  const days = monthMatrix(focus, firstDayOfWeek);
  const shownMonth = focus.getMonth();
  // drop trailing weeks that hold only next month's days
  const weeks: Date[][] = [];
  for (let w = 0; w < 6; w++) {
    const week = days.slice(w * 7, w * 7 + 7);
    if (w < 4 || week.some((d) => d.getMonth() === shownMonth)) weeks.push(week);
  }

  const dayCell = (d: Date) => {
    const iso = toISO(d);
    const inMonth = d.getMonth() === shownMonth;
    const selected = iso === value;
    const isToday = iso === today;
    const disabled = isDisabled(iso);
    const focused = iso === toISO(focus);
    const list = eventsByDay.get(iso) ?? [];
    const { shown, more } = splitItems(list, maxEvents);
    const info: CalendarCellInfo = { type: 'date', date: d, today: isToday, inView: inMonth, selected };
    const extra = fullCellRender ? null : cellRender?.(iso, info);

    const number = (
      <span
        {...slot(
          'cell-date',
          cx(
            'inline-flex items-center justify-center rounded-full tabular-nums',
            fullscreen ? 'size-7 self-end text-sm' : 'size-8 text-sm',
            // days of the neighbouring months: only the number is muted, their events keep full contrast
            !inMonth && !isToday && !selected && 'text-ink/65 dark:text-ink-dark/65',
            isToday && !selected && 'font-semibold text-primary ring-1 ring-primary dark:text-primary-light dark:ring-primary-light',
            selected && 'bg-primary font-semibold text-white'
          )
        )}
      >
        {d.getDate()}
      </span>
    );

    return (
      <div
        key={iso}
        role="gridcell"
        data-cell={iso}
        tabIndex={focused ? 0 : -1}
        aria-selected={selected}
        aria-disabled={disabled || undefined}
        aria-current={isToday ? 'date' : undefined}
        aria-label={`${d.getDate()} ${locale.months[d.getMonth()]} ${d.getFullYear()}${list.length ? `, ${locale.events(list.length)}` : ''}`}
        onClick={() => {
          setKeyboard(false);
          pick(iso);
        }}
        {...slot(
          'cell',
          cx(
            'group/cell relative outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-inset',
            disabled ? 'cursor-not-allowed bg-black/[0.03] dark:bg-white/[0.03]' : 'cursor-pointer',
            fullscreen
              ? cx(
                  'flex min-h-28 min-w-0 flex-col gap-1 border-t-2 p-1.5 transition-colors',
                  selected ? 'border-primary bg-primary/[0.06] dark:bg-primary/15' : 'border-line dark:border-line-dark',
                  !disabled && !selected && 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                )
              : cx('flex h-10 flex-col items-center justify-center', !disabled && !selected && '[&>span:first-child]:hover:bg-black/[0.06] dark:[&>span:first-child]:hover:bg-white/10'),
            disabled && 'opacity-40'
          )
        )}
      >
        {fullCellRender ? (
          fullCellRender(iso, info)
        ) : (
          <>
            {number}
            {fullscreen ? (
              <div {...slot('cell-content', 'flex min-w-0 flex-col gap-0.5')}>
                {shown.map((ev, i) => (
                  <EventChip key={ev.key ?? i} event={ev} onClick={onEventClick} slot={slot} />
                ))}
                {more > 0 && (
                  // clicks and keys inside the "+n more" popup (rendered in a portal) must not select the day
                  <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                  <FloatingTrigger
                    trigger="click"
                    placement="bottom"
                    role="dialog"
                    zIndex={1030}
                    panelClassName="rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
                    arrowClassName="border border-line bg-surface dark:border-line-dark dark:bg-surface-dark"
                    popup={
                      <div className="flex w-56 flex-col gap-1 p-2">
                        <div className="px-1 pb-1 text-xs font-medium text-ink/65 dark:text-ink-dark/65">
                          {d.getDate()} {locale.months[d.getMonth()]}
                        </div>
                        {list.map((ev, i) => (
                          <EventChip key={ev.key ?? i} event={ev} onClick={onEventClick} slot={slot} />
                        ))}
                      </div>
                    }
                  >
                    <button
                      type="button"
                      className="w-full cursor-pointer rounded px-1.5 py-0.5 text-left text-xs text-ink/65 hover:bg-black/[0.05] hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark"
                    >
                      {locale.more(more)}
                    </button>
                  </FloatingTrigger>
                  </div>
                )}
                {extra}
              </div>
            ) : (
              (list.length > 0 || extra) && (
                <span {...slot('cell-content', 'flex h-1.5 items-center gap-0.5')} aria-hidden="true">
                  {list.slice(0, 3).map((ev, i) => (
                    // small calendar: up to three colored dots instead of titles
                    <span key={i} className={cx('size-1 rounded-full', (colorOf(ev.color) ?? EVENT_COLORS.primary).dot)} />
                  ))}
                  {extra}
                </span>
              )
            )}
          </>
        )}
      </div>
    );
  };

  const monthCell = (m: number) => {
    const d = new Date(focus.getFullYear(), m, 1);
    const key = monthKey(d);
    const selected = value?.slice(0, 7) === key;
    const isNow = today.slice(0, 7) === key;
    const disabled = !inRange(key, validRange);
    const count = [...eventsByDay.entries()].reduce((n, [k, l]) => (k.startsWith(key) ? n + l.length : n), 0);
    const info: CalendarCellInfo = { type: 'month', date: d, today: isNow, inView: true, selected };
    const extra = fullCellRender ? null : cellRender?.(key, info);
    return (
      <div
        key={key}
        role="gridcell"
        data-cell={key}
        tabIndex={key === monthKey(focus) ? 0 : -1}
        aria-selected={selected}
        aria-disabled={disabled || undefined}
        aria-current={isNow ? 'date' : undefined}
        onClick={() => {
          setKeyboard(false);
          if (!disabled) pick(key, 'month');
        }}
        {...slot(
          'cell',
          cx(
            'relative flex flex-col gap-1 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-inset',
            fullscreen ? 'min-h-24 border-t-2 p-2 transition-colors' : 'h-14 items-center justify-center rounded-md text-sm',
            fullscreen && (selected ? 'border-primary bg-primary/[0.06] dark:bg-primary/15' : 'border-line dark:border-line-dark'),
            !fullscreen && selected && 'bg-primary text-white',
            disabled ? 'cursor-not-allowed opacity-40' : cx('cursor-pointer', !selected && 'hover:bg-black/[0.03] dark:hover:bg-white/[0.05]')
          )
        )}
      >
        {fullCellRender ? (
          fullCellRender(key, info)
        ) : (
          <>
            <span {...slot('cell-date', cx('font-medium', isNow && !selected && 'text-primary dark:text-primary-light'))}>{fullscreen ? locale.months[m] : locale.monthsShort[m]}</span>
            {fullscreen && count > 0 && <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.events(count)}</span>}
            {extra}
          </>
        )}
      </div>
    );
  };

  const order = weekdayOrder(firstDayOfWeek);

  return (
    <div {...rest} {...slot('root', cx('text-ink dark:text-ink-dark', !fullscreen && 'w-80 rounded-lg border border-line bg-surface p-3 dark:border-line-dark dark:bg-surface-dark'))}>
      {header}
      <div ref={gridRef} role="grid" aria-label={ariaLabel ?? title} onKeyDown={onGridKey} onBlur={() => setKeyboard(false)} {...slot('grid', '')}>
        {mode === 'year' ? (
          [0, 3, 6, 9].map((start) => (
            <div key={start} role="row" className={cx('grid grid-cols-3', fullscreen ? 'gap-x-2' : 'gap-1 py-0.5')}>
              {[0, 1, 2].map((i) => monthCell(start + i))}
            </div>
          ))
        ) : (
          <>
            <div role="row" className={cx('grid grid-cols-7', fullscreen ? 'gap-x-1.5 pb-1' : 'pb-1')}>
              {order.map((w) => (
                <div key={w} role="columnheader" aria-label={locale.weekdays[w]} {...slot('weekday', cx('text-xs font-medium text-ink/65 dark:text-ink-dark/65', fullscreen ? 'px-1.5 text-right' : 'text-center'))}>
                  {fullscreen ? locale.weekdays[w] : locale.weekdaysNarrow[w]}
                </div>
              ))}
            </div>
            {weeks.map((week, w) => (
              <div key={w} role="row" className={cx('grid grid-cols-7', fullscreen && 'gap-x-1.5')}>
                {week.map(dayCell)}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
