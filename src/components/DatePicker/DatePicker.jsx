import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.jsx';
import { HEIGHT, ROUNDED, cx, unless } from '../../lib/cx.js';
import { computePosition } from '../../lib/floating.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { FIELD_SIZES, fieldBox, fullWidthUnless, innerInput, useControlled, useFieldProps } from '../Form/context.js';

const INPUT_TYPES = { date: 'date', week: 'week', month: 'month', time: 'time' };

const DEFAULT_LOCALE = {
  placeholder: 'Select date',
  today: 'Today',
  clear: 'Clear',
  prevYear: 'Previous year',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  nextYear: 'Next year',
  months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
};

// --- date helpers (local time, 'YYYY-MM-DD' strings compare correctly as text) ---
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null; // rejects 2026-02-31
}
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function addMonths(d, n) {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last));
}
const startOfToday = () => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};

/**
 * Date picker.
 * Values are plain strings:
 *   date 'YYYY-MM-DD', month 'YYYY-MM', week 'YYYY-Www', time 'HH:mm', showTime 'YYYY-MM-DDTHH:mm'.
 * picker="date" (the default) has its own calendar panel; the other pickers and showTime use the browser's input.
 *
 * @param {string|null} value
 * @param {string} defaultValue
 * @param {(value: string|null, dateString: string) => void} onChange
 * @param {'date'|'week'|'month'|'time'} picker
 * @param {boolean} showTime     date + time
 * @param {string} min           earliest selectable value
 * @param {string} max           latest selectable value
 * @param {boolean} allowClear
 * @param {object} locale        texts of the calendar panel (placeholder, today, months, weekdays, ...)
 */
export default function DatePicker({
  value: valueProp,
  defaultValue = null,
  onChange,
  picker = 'date',
  showTime = false,
  min,
  max,
  allowClear = true,
  placeholder,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  variant: variantProp,
  className,
  locale,
  ...rest
}) {
  const field = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
  const [value, setValue] = useControlled(valueProp, defaultValue);

  const change = (v) => {
    const next = v === '' ? null : v;
    setValue(next);
    onChange?.(next, v);
  };

  const shared = { value, change, min, max, allowClear, placeholder, className, ...field, rest };
  return picker === 'date' && !showTime ? (
    <CalendarPicker {...shared} locale={{ ...DEFAULT_LOCALE, ...locale }} />
  ) : (
    <NativePicker {...shared} type={showTime && picker === 'date' ? 'datetime-local' : (INPUT_TYPES[picker] ?? 'date')} />
  );
}

function ClearButton({ onClick, className }) {
  return (
    <button
      type="button"
      aria-label="Clear"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cx('shrink-0 cursor-pointer text-ink/40 hover:text-ink/70 dark:text-ink-dark/40 dark:hover:text-ink-dark/70 [&_svg]:size-4', className)}
    >
      <CircleX />
    </button>
  );
}

/** week / month / time / showTime: the browser's own input. */
function NativePicker({ value, change, min, max, allowClear, placeholder, size, status, disabled, variant, id, className, type, rest }) {
  const s = FIELD_SIZES[size];
  return (
    <span className={cx('group/field flex items-center gap-2', fullWidthUnless(className), unless(className, s.h, HEIGHT), s.px, s.text, fieldBox({ status, disabled, variant, rounded: unless(className, 'rounded-md', ROUNDED) }), className)}>
      <input
        id={id}
        type={type}
        value={value ?? ''}
        min={min}
        max={max}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={status === 'error' || undefined}
        onChange={(e) => change(e.target.value)}
        className={cx(innerInput, '[color-scheme:light] dark:[color-scheme:dark]', !value && 'text-ink/45 dark:text-ink-dark/45')}
        {...rest}
      />
      {allowClear && value && !disabled && <ClearButton onClick={() => change('')} className="flex opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100" />}
    </span>
  );
}

/** picker="date": text input (type YYYY-MM-DD) + calendar panel. */
function CalendarPicker({ value, change, min, max, allowClear, placeholder, size, status, disabled, variant, id, className, locale, rest: allRest }) {
  const { onKeyDown: onKeyDownProp, onBlur: onBlurProp, ...rest } = allRest;
  const s = FIELD_SIZES[size];
  const [open, setOpen] = useState(false);
  // Esc is handled in onKeyDown; registering keeps a Modal around the picker from closing too.
  useEscapeLayer(open);
  const [text, setText] = useState(value ?? '');
  const [view, setView] = useState(() => parseISO(value) ?? startOfToday()); // highlighted day; its month is shown
  const [pos, setPos] = useState(null);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => setText(value ?? ''), [value]);

  const inRange = (iso) => (!min || iso >= min) && (!max || iso <= max);

  const place = useCallback(() => {
    if (!boxRef.current || !panelRef.current) return;
    const p = computePosition(boxRef.current.getBoundingClientRect(), panelRef.current.offsetWidth, panelRef.current.offsetHeight, 'bottomLeft', 4);
    setPos({ top: p.top, left: p.left });
  }, []);

  const openPanel = () => {
    if (disabled || open) return;
    setView(parseISO(value) ?? startOfToday());
    setPos(null);
    setOpen(true);
  };

  /** Keep what was typed when it is a valid, allowed date; otherwise go back to the current value. */
  const applyText = () => {
    if (text === '') {
      if (value) change('');
    } else if (text !== value) {
      if (parseISO(text) && inRange(text)) change(text);
      else setText(value ?? '');
    }
  };
  const applyRef = useRef(applyText);
  applyRef.current = applyText;

  const finish = useCallback(() => {
    setOpen(false);
    applyRef.current();
  }, []);

  const commit = (date) => {
    const iso = toISO(date);
    if (!inRange(iso)) return;
    if (iso !== value) change(iso);
    setText(iso);
    setOpen(false);
  };

  const clear = () => {
    change('');
    setText('');
    inputRef.current?.focus();
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, view, place]);

  useEffect(() => {
    if (!open) return;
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

  const onText = (e) => {
    const t = e.target.value;
    setText(t);
    if (t === '') return;
    const d = parseISO(t);
    if (d) setView(d);
    if (!open) openPanel();
  };

  const onKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) {
      e.preventDefault();
      setView((v) => addDays(v, moves[e.key]));
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      setView((v) => addMonths(v, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1)));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const typed = parseISO(text);
      if (text === '') {
        if (value) change('');
        setOpen(false);
      } else commit(typed && text !== value ? typed : view);
    } else if (e.key === 'Escape') {
      setOpen(false);
      setText(value ?? '');
    } else if (e.key === 'Tab') {
      finish();
    }
  };

  // While open, the panel keeps focus in the input and outside clicks call finish(); this covers a closed panel.
  const onBlur = () => !open && applyText();

  // 6 weeks starting on the Sunday on/before the 1st of the shown month.
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const gridStart = addDays(first, -first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const todayISO = toISO(startOfToday());
  const viewISO = toISO(view);

  const navButton = (label, Icon, delta) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => setView((v) => addMonths(v, delta))}
      className="flex size-7 cursor-pointer items-center justify-center rounded text-ink/50 hover:bg-black/5 hover:text-ink dark:text-ink-dark/50 dark:hover:bg-white/10 dark:hover:text-ink-dark"
    >
      <Icon className="size-4" />
    </button>
  );

  const clearable = allowClear && value && !disabled;

  return (
    <>
      <span
        ref={boxRef}
        onClick={() => {
          inputRef.current?.focus();
          openPanel();
        }}
        className={cx(
          'group/field flex cursor-text items-center gap-2',
          fullWidthUnless(className),
          unless(className, s.h, HEIGHT),
          s.px,
          s.text,
          fieldBox({ status, disabled, variant, active: open, rounded: unless(className, 'rounded-md', ROUNDED) }),
          className
        )}
      >
        <input
          ref={inputRef}
          id={id}
          value={text}
          placeholder={placeholder ?? locale.placeholder}
          disabled={disabled}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-invalid={status === 'error' || undefined}
          {...rest}
          onChange={onText}
          // the app's own handlers run too (form libraries pass onBlur), instead of replacing these
          onKeyDown={(e) => {
            onKeyDown(e);
            onKeyDownProp?.(e);
          }}
          onBlur={(e) => {
            onBlur();
            onBlurProp?.(e);
          }}
          className={innerInput}
        />
        <Calendar className={cx('size-4 shrink-0 text-ink/40 dark:text-ink-dark/40', clearable && 'group-hover/field:hidden')} />
        {clearable && (
          <ClearButton
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
            className="hidden group-hover/field:flex"
          />
        )}
      </span>

      {open &&
        createPortal(
          <div
            data-popup
            ref={panelRef}
            role="dialog"
            aria-label={`${locale.months[view.getMonth()]} ${view.getFullYear()}`}
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            style={{ position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }}
            className="z-[1050] w-[17.5rem] rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
          >
            <div className="flex items-center gap-0.5 border-b border-line px-2 py-1.5 dark:border-line-dark">
              {navButton(locale.prevYear, ChevronsLeft, -12)}
              {navButton(locale.prevMonth, ChevronLeft, -1)}
              <span className="flex-1 text-center font-semibold" aria-live="polite">
                {locale.months[view.getMonth()]} {view.getFullYear()}
              </span>
              {navButton(locale.nextMonth, ChevronRight, 1)}
              {navButton(locale.nextYear, ChevronsRight, 12)}
            </div>

            <div role="grid" className="grid grid-cols-7 gap-y-1 p-2">
              {locale.weekdays.map((w) => (
                <span key={w} role="columnheader" className="flex h-7 items-center justify-center text-xs text-ink/50 dark:text-ink-dark/50">
                  {w}
                </span>
              ))}
              {days.map((d) => {
                const iso = toISO(d);
                const outside = d.getMonth() !== view.getMonth();
                const selected = iso === value;
                const allowed = inRange(iso);
                return (
                  <button
                    key={iso}
                    type="button"
                    role="gridcell"
                    tabIndex={-1}
                    aria-selected={selected}
                    aria-disabled={!allowed || undefined}
                    aria-current={iso === todayISO ? 'date' : undefined}
                    onClick={() => commit(d)}
                    onMouseEnter={() => allowed && !outside && setView(d)}
                    className={cx(
                      // round days; the chosen one is a filled circle, today has a small dot under its number
                      'relative mx-auto flex size-8 items-center justify-center rounded-full',
                      !allowed
                        ? 'cursor-not-allowed text-ink/25 dark:text-ink-dark/25'
                        : selected
                          ? 'cursor-pointer bg-primary font-medium text-white'
                          : cx(
                              'cursor-pointer',
                              outside ? 'text-ink/35 dark:text-ink-dark/35' : iso === todayISO && 'font-semibold text-primary dark:text-primary-light',
                              iso === viewISO ? 'bg-black/5 dark:bg-white/10' : 'hover:bg-black/5 dark:hover:bg-white/10'
                            ),
                      iso === todayISO && 'after:absolute after:bottom-1 after:size-1 after:rounded-full',
                      iso === todayISO && (selected ? 'after:bg-white' : 'after:bg-primary')
                    )}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-center border-t border-line py-2 dark:border-line-dark">
              <button
                type="button"
                disabled={!inRange(todayISO)}
                onClick={() => commit(startOfToday())}
                className="cursor-pointer rounded px-2 py-0.5 text-primary dark:text-primary-light hover:bg-primary/10 disabled:cursor-not-allowed disabled:text-ink/30 dark:disabled:text-ink-dark/30 disabled:hover:bg-transparent"
              >
                {locale.today}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
