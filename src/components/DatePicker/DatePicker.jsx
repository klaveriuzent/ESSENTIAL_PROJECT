import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { FIELD_SIZES, fieldBox, innerInput, useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { addDays, addMonths, monthGrid, parseISO, startOfToday, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import RangePicker from './RangePicker.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX };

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

/** classNames / styles with the popupClassName / popupStyle aliases folded into the popup part. */
const withPopupAlias = (classNames, styles, popupClassName, popupStyle) => ({
  classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
  styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
});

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
 * @param {(date: string, info: { date: Date, type: 'date', today, selected, disabled, outside }) => ReactNode} cellRender
 *                               content of a day cell (date is 'YYYY-MM-DD'), e.g. to mark holidays or deadlines
 * @param {() => ReactNode} renderExtraFooter   extra content at the bottom of the calendar panel
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, input, suffix, clear, popup, header, body,
 *                               weekday, cell, extra, footer (parts carry data-slot="date-picker-<part>"); week / month /
 *                               time / showTime use only root, input and clear
 * Other props (aria-*, data-*, name, onBlur, ...) reach the input.
 * Defaults for every DatePicker can come from <ConfigProvider components={{ DatePicker: {...} }}>.
 */
function DatePicker(props) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    picker = 'date',
    showTime = false,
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
    locale,
    ...rest
  } = useComponentProps('DatePicker', props);
  const slot = slots('date-picker', { className, style, ...withPopupAlias(classNames, styles, popupClassName, popupStyle) });
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('DatePicker');
  const field = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const texts = useComponentLocale('DatePicker', DEFAULT_LOCALE, locale);

  const change = (v) => {
    const next = v === '' ? null : v;
    setValue(next);
    onChange?.(next, v);
  };

  const shared = { value, change, min, max, allowClear, placeholder, slot, clearLabel: texts.clear, ...field, rest };
  return picker === 'date' && !showTime ? (
    <CalendarPicker {...shared} locale={texts} cellRender={cellRender} renderExtraFooter={renderExtraFooter} />
  ) : (
    <NativePicker {...shared} type={showTime && picker === 'date' ? 'datetime-local' : (INPUT_TYPES[picker] ?? 'date')} />
  );
}

function ClearButton({ onClick, className, label = 'Clear', slot }) {
  const { CircleX } = useIcons(ICONS);
  return (
    <button
      type="button"
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      {...slot('clear', cx('shrink-0 cursor-pointer text-ink/65 hover:text-ink/70 dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [&_svg]:size-4', className))}
    >
      <CircleX />
    </button>
  );
}

/** week / month / time / showTime: the browser's own input. */
function NativePicker({ value, change, min, max, allowClear, clearLabel, placeholder, size, status, disabled, variant, id, slot, type, rest }) {
  const s = FIELD_SIZES[size];
  return (
    <span {...slot('root', cx('group/field flex w-full items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, rounded: 'rounded-md' })))}>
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
        {...slot('input', cx(innerInput, '[color-scheme:light] dark:[color-scheme:dark]', !value && 'text-ink/65 dark:text-ink-dark/65'))}
        {...rest}
      />
      {allowClear && value && !disabled && (
        <ClearButton slot={slot} label={clearLabel} onClick={() => change('')} className="flex opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100" />
      )}
    </span>
  );
}

/** picker="date": text input (type YYYY-MM-DD) + calendar panel. */
function CalendarPicker({ value, change, min, max, allowClear, clearLabel: _clearLabel, placeholder, size, status, disabled, variant, id, slot, locale, cellRender, renderExtraFooter, rest: allRest }) {
  const { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } = useIcons(ICONS);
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
  const days = monthGrid(view);
  const todayISO = toISO(startOfToday());
  const viewISO = toISO(view);

  const navButton = (label, Icon, delta) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => setView((v) => addMonths(v, delta))}
      className="flex size-7 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark"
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
        {...slot('root', cx('group/field flex w-full cursor-text items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, active: open, rounded: 'rounded-md' })))}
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
          {...slot('input', innerInput)}
        />
        <Calendar {...slot('suffix', cx('size-4 shrink-0 text-ink/65 dark:text-ink-dark/65', clearable && 'group-hover/field:hidden'))} />
        {clearable && (
          <ClearButton
            slot={slot}
            label={locale.clear}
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
            {...slot(
              'popup',
              'z-[1050] w-[17.5rem] rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
              { position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }
            )}
          >
            <div {...slot('header', 'flex items-center gap-0.5 border-b border-line px-2 py-1.5 dark:border-line-dark')}>
              {navButton(locale.prevYear, ChevronsLeft, -12)}
              {navButton(locale.prevMonth, ChevronLeft, -1)}
              <span className="flex-1 text-center font-semibold" aria-live="polite">
                {locale.months[view.getMonth()]} {view.getFullYear()}
              </span>
              {navButton(locale.nextMonth, ChevronRight, 1)}
              {navButton(locale.nextYear, ChevronsRight, 12)}
            </div>

            <div role="grid" {...slot('body', 'grid grid-cols-7 gap-y-1 p-2')}>
              {locale.weekdays.map((w) => (
                <span key={w} role="columnheader" {...slot('weekday', 'flex h-7 items-center justify-center text-xs text-ink/65 dark:text-ink-dark/65')}>
                  {w}
                </span>
              ))}
              {days.map((d) => {
                const iso = toISO(d);
                const outside = d.getMonth() !== view.getMonth();
                const selected = iso === value;
                const allowed = inRange(iso);
                const today = iso === todayISO;
                return (
                  <button
                    key={iso}
                    type="button"
                    role="gridcell"
                    tabIndex={-1}
                    aria-selected={selected}
                    aria-disabled={!allowed || undefined}
                    aria-current={today ? 'date' : undefined}
                    onClick={() => commit(d)}
                    onMouseEnter={() => allowed && !outside && setView(d)}
                    {...slot(
                      'cell',
                      cx(
                        // round days; the chosen one is a filled circle, today has a small dot under its number
                        'relative mx-auto flex size-8 items-center justify-center rounded-full',
                        !allowed
                          ? 'cursor-not-allowed text-ink/25 dark:text-ink-dark/25'
                          : selected
                            ? 'cursor-pointer bg-primary font-medium text-white'
                            : cx(
                                'cursor-pointer',
                                outside ? 'text-ink/65 dark:text-ink-dark/65' : today && 'font-semibold text-primary dark:text-primary-light',
                                iso === viewISO ? 'bg-black/5 dark:bg-white/10' : 'hover:bg-black/5 dark:hover:bg-white/10'
                              ),
                        today && 'after:absolute after:bottom-1 after:size-1 after:rounded-full',
                        today && (selected ? 'after:bg-white' : 'after:bg-primary')
                      )
                    )}
                  >
                    {cellRender ? cellRender(iso, { date: d, type: 'date', today, selected, disabled: !allowed, outside }) : d.getDate()}
                  </button>
                );
              })}
            </div>

            {renderExtraFooter && <div {...slot('extra', 'border-t border-line px-3 py-2 dark:border-line-dark')}>{renderExtraFooter()}</div>}
            <div {...slot('footer', 'flex justify-center border-t border-line py-2 dark:border-line-dark')}>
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

DatePicker.RangePicker = RangePicker;

export default DatePicker;
