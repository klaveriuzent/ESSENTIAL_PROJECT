import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { FIELD_SIZES, fieldBox, innerInput, useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { DEFAULT_PRESETS, addDays, addMonths, isPreset, monthGrid, orderRange, parseISO, presetRange, startOfToday, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX };

const DEFAULT_LOCALE = {
  startPlaceholder: 'Start date',
  clear: 'Clear',
  endPlaceholder: 'End date',
  prevYear: 'Previous year',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  nextYear: 'Next year',
  pickEnd: 'Now pick the end date',
  days: (n) => (n === 1 ? '1 day' : `${n} days`),
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  presets: {
    today: 'Today',
    yesterday: 'Yesterday',
    last7Days: 'Last 7 days',
    last30Days: 'Last 30 days',
    thisWeek: 'This week',
    lastWeek: 'Last week',
    thisMonth: 'This month',
    lastMonth: 'Last month',
    thisQuarter: 'This quarter',
    lastQuarter: 'Last quarter',
    thisYear: 'This year',
    lastYear: 'Last year',
  },
};

const firstOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5) + 1;

/**
 * Date range picker (DatePicker.RangePicker): two typed inputs and a two-month panel with quick ranges.
 * The value is [start, end] as 'YYYY-MM-DD' strings, or null.
 *
 * @param {[string, string]|null} value / defaultValue
 * @param {(value: [string, string]|null, dateStrings: [string, string]) => void} onChange
 * @param {true|(string|{label, value})[]} presets  quick ranges on the left: true = the common ones, or a list of
 *   built-in names ('today', 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth',
 *   'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') and own { label, value: [start, end] | (today: Date) => [start, end] }
 * @param {string} min / max            selectable range
 * @param {[string, string]} placeholder
 * @param {boolean} allowClear
 * @param {object} locale               texts (placeholders, months, weekdays, presets labels, days(n))
 * @param {(date: string, info: { date: Date, type: 'date', today, selected, disabled, inRange, start, end }) => ReactNode} cellRender
 *                                      content of a day cell (date is 'YYYY-MM-DD'), e.g. to mark holidays
 * @param {() => ReactNode} renderExtraFooter   extra content at the bottom of the panel
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles  class / style per part: root, input, separator, suffix, clear, popup, presets,
 *                                      preset, panel (one month), header, body, weekday, cell, extra, footer
 *                                      (parts carry data-slot="range-picker-<part>")
 * Other props (aria-*, data-*, ...) reach the start input.
 * Defaults for every RangePicker can come from <ConfigProvider components={{ 'DatePicker.RangePicker': {...} }}>.
 */
export default function RangePicker(props) {
  const {
  value: valueProp,
  defaultValue = null,
  onChange,
  presets,
  min,
  max,
  allowClear = true,
  placeholder,
  size: _size, // resolved below, so a preset size sits under the Form size
  status: statusProp,
  disabled: _disabled,
  id: idProp,
  variant: _variant,
  className,
  style,
  classNames,
  styles,
  popupClassName,
  popupStyle,
  cellRender,
  renderExtraFooter,
  locale: localeProp,
  ...rest
  } = useComponentProps('DatePicker.RangePicker', props);
  const slot = slots('range-picker', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } = useIcons(ICONS);
  const locale = useComponentLocale('RangePicker', DEFAULT_LOCALE, localeProp);
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('DatePicker.RangePicker');
  const field = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const { size, status, disabled, variant, id } = field;
  const s = FIELD_SIZES[size];
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const [open, setOpen] = useState(false);
  useEscapeLayer(open);
  const [active, setActive] = useState(0); // the input being filled: 0 start, 1 end
  const [texts, setTexts] = useState(() => [value?.[0] ?? '', value?.[1] ?? '']);
  const [draft, setDraft] = useState(null); // the first picked day, while waiting for the second
  const [hover, setHover] = useState(null); // day (or preset range) under the pointer
  const [cursor, setCursor] = useState(() => parseISO(value?.[0]) ?? startOfToday()); // keyboard day
  const [view, setView] = useState(() => firstOfMonth(cursor)); // first month shown
  const [pos, setPos] = useState(null);
  const boxRef = useRef(null);
  const panelRef = useRef(null);
  const inputs = [useRef(null), useRef(null)];

  useEffect(() => setTexts([value?.[0] ?? '', value?.[1] ?? '']), [value?.[0], value?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  const allowed = (iso) => (!min || iso >= min) && (!max || iso <= max);
  const presetList = presets === true ? DEFAULT_PRESETS : Array.isArray(presets) ? presets : [];
  const presetLabel = (p) => (typeof p === 'string' ? (locale.presets[p] ?? p) : p.label);

  const change = (range) => {
    const next = range && range[0] && range[1] ? range : null;
    setValue(next);
    onChange?.(next, next ? [...next] : ['', '']);
  };

  const place = useCallback(() => {
    if (!boxRef.current || !panelRef.current) return;
    const p = computePosition(boxRef.current.getBoundingClientRect(), panelRef.current.offsetWidth, panelRef.current.offsetHeight, 'bottomLeft', 4);
    setPos({ top: p.top, left: p.left });
  }, []);

  const showMonthOf = (d) =>
    setView((v) => {
      if (d < v) return firstOfMonth(d);
      if (d >= addMonths(v, 2)) return firstOfMonth(addMonths(d, -1));
      return v;
    });

  const openPanel = (which) => {
    setActive(which);
    if (disabled || open) return;
    const start = parseISO(value?.[which]) ?? parseISO(value?.[0]) ?? startOfToday();
    setCursor(start);
    setView(firstOfMonth(which === 1 && value ? addMonths(start, -1) : start));
    setDraft(null);
    setHover(null);
    setPos(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setDraft(null);
    setHover(null);
  };

  /** Keep typed dates when both are valid and allowed; otherwise go back to the value. */
  const applyTexts = () => {
    const [a, b] = texts;
    if (a === '' && b === '') {
      if (value) change(null);
    } else if (parseISO(a) && parseISO(b) && allowed(a) && allowed(b)) {
      const next = orderRange(a, b);
      if (next[0] !== value?.[0] || next[1] !== value?.[1]) change(next);
      else setTexts(next);
    } else setTexts([value?.[0] ?? '', value?.[1] ?? '']);
  };
  const applyRef = useRef(applyTexts);
  applyRef.current = applyTexts;

  const finish = useCallback(() => {
    setOpen(false);
    setDraft(null);
    setHover(null);
    applyRef.current();
  }, []);

  const commit = (range) => {
    change(range);
    setTexts(range);
    close();
  };

  const pick = (d) => {
    const iso = toISO(d);
    if (!allowed(iso)) return;
    setCursor(d);
    if (draft) commit(orderRange(draft, iso));
    else if (active === 1 && value) commit(orderRange(value[0], iso)); // changing only the end
    else {
      setDraft(iso);
      setTexts([iso, '']);
      setActive(1);
    }
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, view, place]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !boxRef.current?.contains(e.target) && !panelRef.current?.contains(e.target) && finish();
    const onMove = (e) => !panelRef.current?.contains(e.target) && place();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, finish, place]);

  const onText = (which) => (e) => {
    const t = e.target.value;
    setTexts((old) => (which === 0 ? [t, old[1]] : [old[0], t]));
    const d = parseISO(t);
    if (d) {
      setCursor(d);
      showMonthOf(d);
    }
    if (!open) openPanel(which);
  };

  const onKeyDown = (which) => (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        openPanel(which);
      }
      return;
    }
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) {
      e.preventDefault();
      const d = addDays(cursor, moves[e.key]);
      setCursor(d);
      setHover(toISO(d));
      showMonthOf(d);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const d = addMonths(cursor, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1));
      setCursor(d);
      showMonthOf(d);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const [a, b] = texts;
      if (parseISO(a) && parseISO(b) && (a !== value?.[0] || b !== value?.[1])) finish();
      else {
        pick(cursor);
        if (!draft && !(active === 1 && value)) inputs[1].current?.focus();
      }
    } else if (e.key === 'Escape') {
      close();
      setTexts([value?.[0] ?? '', value?.[1] ?? '']);
    } else if (e.key === 'Tab' && (which === 1 || e.shiftKey)) {
      finish();
    }
  };

  // what the calendar highlights: the draft + hovered day, a hovered preset, or the value
  const preview = Array.isArray(hover) ? hover : draft ? orderRange(draft, hover ?? draft) : value;
  const todayISO = toISO(startOfToday());
  const cursorISO = toISO(cursor);
  const clearable = allowClear && (value || texts[0] || texts[1]) && !disabled;

  const navButton = (label, Icon, delta, extra) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => setView((v) => addMonths(v, delta))}
      className={cx(
        'flex size-7 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
        extra
      )}
    >
      <Icon className="size-4" />
    </button>
  );

  const month = (first, second) => (
    <div {...slot('panel', cx('w-[17.5rem] p-2', second && 'hidden sm:block'))}>
      <div {...slot('header', 'mb-1 flex h-8 items-center gap-0.5')}>
        {!second && navButton(locale.prevYear, ChevronsLeft, -12)}
        {!second && navButton(locale.prevMonth, ChevronLeft, -1)}
        <span className="flex-1 text-center font-semibold" aria-live="polite">
          {locale.months[first.getMonth()]} {first.getFullYear()}
        </span>
        {/* on a narrow screen only one month shows, so it carries the forward buttons too */}
        {navButton(locale.nextMonth, ChevronRight, 1, !second && 'sm:hidden')}
        {navButton(locale.nextYear, ChevronsRight, 12, !second && 'sm:hidden')}
      </div>
      <div role="grid" aria-label={`${locale.months[first.getMonth()]} ${first.getFullYear()}`} {...slot('body', 'grid grid-cols-7 gap-y-1')}>
        {locale.weekdays.map((w) => (
          <span key={w} role="columnheader" {...slot('weekday', 'flex h-7 items-center justify-center text-xs text-ink/65 dark:text-ink-dark/65')}>
            {w}
          </span>
        ))}
        {monthGrid(first).map((d) => {
          const iso = toISO(d);
          const outside = d.getMonth() !== first.getMonth();
          if (outside) return <span key={iso} aria-hidden="true" />;
          const ok = allowed(iso);
          const [a, b] = preview ?? [];
          const isStart = iso === a;
          const isEnd = iso === b;
          const within = a && b && iso > a && iso < b;
          return (
            <div key={iso} className="relative flex h-8 items-center justify-center">
              {/* the band between the two ends; half a cell at each end so the band meets the circles */}
              {a && b && a !== b && (within || isStart || isEnd) && (
                <span aria-hidden="true" className={cx('absolute inset-y-0 bg-primary/10 dark:bg-primary/20', isStart ? 'right-0 left-1/2' : isEnd ? 'right-1/2 left-0' : 'inset-x-0')} />
              )}
              <button
                type="button"
                tabIndex={-1}
                role="gridcell"
                aria-selected={isStart || isEnd || within || undefined}
                aria-disabled={!ok || undefined}
                aria-current={iso === todayISO ? 'date' : undefined}
                onClick={() => pick(d)}
                onMouseEnter={() => ok && (draft || !Array.isArray(hover)) && setHover(iso)}
                {...slot('cell', cx(
                  'relative flex size-8 items-center justify-center rounded-full',
                  !ok
                    ? 'cursor-not-allowed text-ink/25 dark:text-ink-dark/25'
                    : isStart || isEnd
                      ? 'cursor-pointer bg-primary font-medium text-white'
                      : cx(
                          'cursor-pointer hover:bg-black/5 dark:hover:bg-white/10',
                          iso === todayISO && 'font-semibold text-primary dark:text-primary-light',
                          iso === cursorISO && 'ring-1 ring-primary/60 ring-inset'
                        ),
                  iso === todayISO && 'after:absolute after:bottom-1 after:size-1 after:rounded-full',
                  iso === todayISO && (isStart || isEnd ? 'after:bg-white' : 'after:bg-primary')
                ))}
              >
                {cellRender
                  ? cellRender(iso, { date: d, type: 'date', today: iso === todayISO, selected: isStart || isEnd, disabled: !ok, inRange: Boolean(within), start: isStart, end: isEnd })
                  : d.getDate()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const input = (which) => (
    <span className="relative flex min-w-0 flex-1 self-stretch">
      <input
        ref={inputs[which]}
        id={which === 0 ? id : undefined}
        value={texts[which]}
        placeholder={placeholder?.[which] ?? (which === 0 ? locale.startPlaceholder : locale.endPlaceholder)}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-invalid={status === 'error' || undefined}
        onFocus={() => setActive(which)}
        onChange={onText(which)}
        onKeyDown={onKeyDown(which)}
        onBlur={() => !open && applyTexts()}
        {...slot('input', cx(innerInput, 'text-center'))}
        {...(which === 0 ? rest : {})}
      />
      {/* a bar under the input being filled */}
      {open && active === which && <span aria-hidden="true" className="absolute inset-x-1 -bottom-px h-0.5 rounded-full bg-primary" />}
    </span>
  );

  return (
    <>
      <span
        ref={boxRef}
        onMouseDown={(e) => {
          // a press on the box (not on an input) opens the panel on the start input
          if (e.target.tagName !== 'INPUT' && !e.target.closest('button')) {
            e.preventDefault();
            inputs[active].current?.focus();
            openPanel(active);
          }
        }}
        onClick={(e) => e.target.tagName === 'INPUT' && openPanel(e.target === inputs[1].current ? 1 : 0)}
        {...slot('root', cx('group/field flex w-full cursor-text items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' })))}
      >
        {input(0)}
        <span aria-hidden="true" {...slot('separator', 'shrink-0 text-ink/65 dark:text-ink-dark/65')}>
          →
        </span>
        {input(1)}
        <Calendar {...slot('suffix', cx('size-4 shrink-0 text-ink/65 dark:text-ink-dark/65', clearable && 'group-hover/field:hidden'))} />
        {clearable && (
          <button
            type="button"
            aria-label={locale.clear}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              change(null);
              setTexts(['', '']);
              close();
            }}
            {...slot('clear', 'hidden shrink-0 cursor-pointer text-ink/65 group-hover/field:flex hover:text-ink/70 dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [&_svg]:size-4')}
          >
            <CircleX />
          </button>
        )}
      </span>

      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            role="dialog"
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            {...slot(
              'popup',
              'z-[1050] flex max-w-[calc(100vw-1rem)] rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
              { position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }
            )}
          >
            {presetList.length > 0 && (
              <ul {...slot('presets', 'flex w-36 shrink-0 flex-col gap-0.5 border-r border-line p-2 dark:border-line-dark')}>
                {presetList.map((p) => {
                  const range = presetRange(p);
                  const on = isPreset(value, p);
                  return (
                    <li key={presetLabel(p)}>
                      <button
                        type="button"
                        disabled={!range || !allowed(range[0]) || !allowed(range[1])}
                        onMouseEnter={() => !draft && range && setHover(range)}
                        onMouseLeave={() => !draft && setHover(null)}
                        onClick={() => range && commit(range)}
                        {...slot(
                          'preset',
                          cx(
                            'w-full cursor-pointer rounded px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                            on ? 'bg-primary/10 font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light' : 'hover:bg-black/5 dark:hover:bg-white/10'
                          )
                        )}
                      >
                        {presetLabel(p)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="min-w-0">
              <div className="flex" onMouseLeave={() => !Array.isArray(hover) && setHover(null)}>
                {month(view, false)}
                {month(addMonths(view, 1), true)}
              </div>
              {renderExtraFooter && <div {...slot('extra', 'border-t border-line px-3 py-2 dark:border-line-dark')}>{renderExtraFooter()}</div>}
              <div
                {...slot('footer', 'flex min-h-9 items-center justify-between gap-3 border-t border-line px-3 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}
                aria-live="polite"
              >
                {draft ? (
                  <span>{locale.pickEnd}</span>
                ) : preview ? (
                  <>
                    <span className="tabular-nums">
                      {preview[0]} → {preview[1]}
                    </span>
                    <span className="font-medium text-ink/75 dark:text-ink-dark/75">{locale.days(daysBetween(preview[0], preview[1]))}</span>
                  </>
                ) : (
                  <span>&nbsp;</span>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
