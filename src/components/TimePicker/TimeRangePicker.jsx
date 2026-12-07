import { useRef } from 'react';
import { Clock } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, fieldBox, nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';
import { formatTime, parseValue } from '@klaveriuzent/essential-ui-core/TimePicker/time.js';
import TimeInput from './TimeInput.jsx';
import { ClearButton, clockClass, withPopup } from './shared.jsx';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Clock };

/**
 * English texts of TimePicker and TimeRangePicker (both read locale.TimePicker of ConfigProvider, then
 * their locale prop). Kept here, next to a useComponentLocale call, so the locale tooling finds it.
 */
export const DEFAULT_LOCALE = {
  placeholder: 'Select time',
  startPlaceholder: 'Start time',
  endPlaceholder: 'End time',
  selectTime: 'Select time',
  hour: 'Hour',
  minute: 'Min',
  second: 'Sec',
  period: 'AM/PM',
  am: 'AM',
  pm: 'PM',
  now: 'Now',
  ok: 'OK',
  clear: 'Clear',
};

/** [start, end] with nulls -> the value: null when both are empty. */

const pack = (start, end) => (start || end ? [start ?? null, end ?? null] : null);

/**
 * Start and end time in one field (TimePicker.RangePicker), e.g. a meeting or a shift.
 * The value is [start, end] as 'HH:mm' strings (either may be null), or null when both are empty.
 * With `order` (the default) the end column only offers times after the start, and picking a start at
 * or after the end clears the end.
 *
 * Takes the TimePicker props (showSeconds, use12Hours, steps, min / max, disabledTime, size, status,
 * variant, disabled, readOnly, allowClear, locale) plus:
 * @param {[string|null, string|null]|null} value / defaultValue
 * @param {(value: [string|null, string|null]|null, timeStrings: [string, string]) => void} onChange
 * @param {boolean} order              end must be after start (default true)
 * @param {[string, string]} placeholder
 * @param {object} classNames / styles   class / style per part: root, input (both), separator, suffix, clear, and the
 *                                       popup parts of TimePicker (data-slot="time-range-picker-<part>")
 * Other props (data-*, ...) reach the outer element. Preset key:
 * <ConfigProvider components={{ 'TimePicker.RangePicker': {...} }}>; size / disabled / variant of the
 * TimePicker preset apply too.
 */
export default function TimeRangePicker(props) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    order = true,
    showSeconds = false,
    use12Hours = false,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    min,
    max,
    disabledTime,
    allowClear = true,
    readOnly = false,
    placeholder,
    renderExtraFooter,
    popupClassName,
    popupStyle,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    className,
    style,
    classNames,
    styles,
    locale,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('TimePicker.RangePicker', props);
  const slot = slots('time-range-picker', { className, style, ...withPopup(classNames, styles, popupClassName, popupStyle) });
  const { Clock } = useIcons(ICONS);
  const preset = useFieldPreset('TimePicker', 'TimePicker.RangePicker');
  const { size, status, disabled, variant, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const texts = useComponentLocale('TimePicker', DEFAULT_LOCALE, locale);
  const s = FIELD_SIZES[size];
  const boxRef = useRef(null);
  const startRef = useRef(null);
  const endRef = useRef(null);
  const [start, end] = value ?? [null, null];
  const startSec = parseValue(start ?? '');

  const fmt = { showSeconds, use12Hours, am: texts.am, pm: texts.pm };
  const emit = (next) => {
    setValue(next);
    onChange?.(next, next ? next.map((v) => (v ? formatTime(parseValue(v), fmt) : '')) : ['', '']);
  };

  const changeStart = (v) => {
    const sec = parseValue(v ?? '');
    const endSec = parseValue(end ?? '');
    const keepEnd = !order || sec === null || endSec === null || endSec > sec;
    emit(pack(v, keepEnd ? end : null));
    // a start was picked and the end is empty: continue there
    if (v && (!keepEnd || !end)) setTimeout(() => endRef.current?.focus(), 0);
  };
  const changeEnd = (v) => emit(pack(start, v));

  const shared = { showSeconds, use12Hours, hourStep, minuteStep, secondStep, min, max, disabledTime, texts, disabled, readOnly, slot, renderExtraFooter };
  const invalid = status === 'error' || undefined;
  const clearable = allowClear && (start || end) && !disabled && !readOnly;

  return (
    <span
      ref={boxRef}
      role="group"
      {...nameProps(ariaLabel, ariaLabelledby, labelId)}
      {...rest}
      {...slot('root', cx('group/field flex w-full cursor-text items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, rounded: 'rounded-md' })))}
    >
      <TimeInput
        {...shared}
        value={start}
        onCommit={changeStart}
        id={id}
        inputRef={startRef}
        className="w-0"
        placeholder={placeholder?.[0] ?? texts.startPlaceholder}
        inputProps={{ 'aria-label': texts.startPlaceholder, 'aria-invalid': invalid }}
      />
      <span aria-hidden="true" {...slot('separator', 'shrink-0 text-ink/65 dark:text-ink-dark/65')}>
        &ndash;
      </span>
      <TimeInput
        {...shared}
        value={end}
        onCommit={changeEnd}
        id={id ? `${id}-end` : undefined}
        inputRef={endRef}
        className="w-0"
        filter={order && startSec !== null ? (sec) => sec > startSec : undefined}
        placeholder={placeholder?.[1] ?? texts.endPlaceholder}
        inputProps={{ 'aria-label': texts.endPlaceholder, 'aria-invalid': invalid }}
      />
      <Clock aria-hidden="true" {...slot('suffix', clockClass(clearable))} />
      {clearable && (
        <ClearButton
          slot={slot}
          label={texts.clear}
          onClick={(e) => {
            e.stopPropagation();
            emit(null);
            startRef.current?.focus();
          }}
        />
      )}
    </span>
  );
}
