import { useRef } from 'react';
import { Clock } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';
import { formatTime, parseValue } from '@klaveriuzent/essential-ui-core/TimePicker/time.js';
import TimeInput from './TimeInput.jsx';
import { ClearButton, clockClass, withPopup } from './shared.jsx';
import TimeRangePicker, { DEFAULT_LOCALE } from './TimeRangePicker.jsx';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Clock };

/**
 * Time-of-day picker: type a time or pick it from hour / minute (/ second, AM/PM) columns.
 * The value is a 24-hour string 'HH:mm' ('HH:mm:ss' with showSeconds), or null.
 *
 * @param {string|null} value / defaultValue
 * @param {(value: string|null, timeString: string) => void} onChange  timeString is the text shown in the field
 * @param {boolean} showSeconds
 * @param {boolean} use12Hours       show 12-hour text and an AM/PM column (the value stays 24-hour)
 * @param {number} hourStep / minuteStep / secondStep
 * @param {string} min / max         earliest / latest time, inclusive ('HH:mm')
 * @param {() => { disabledHours?, disabledMinutes?, disabledSeconds? }} disabledTime
 * @param {boolean} allowClear
 * @param {boolean} readOnly
 * @param {object} locale            texts (placeholder, hour, minute, second, now, ok, clear, am, pm, ...)
 * @param {() => ReactNode} renderExtraFooter   content above the Now / OK row of the popup
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, input, suffix, clear, popup, columns, column,
 *                                       column-title, cell, extra, footer, now, ok (data-slot="time-picker-<part>")
 * Other props (name, aria-*, onBlur, ...) reach the native <input>. Defaults for every TimePicker can come from
 * <ConfigProvider components={{ TimePicker: {...} }}>.
 */
function TimePicker(props) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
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
    ...rest // reaches the native <input>
  } = useComponentProps('TimePicker', props);
  const slot = slots('time-picker', { className, style, ...withPopup(classNames, styles, popupClassName, popupStyle) });
  const { Clock } = useIcons(ICONS);
  const preset = useFieldPreset('TimePicker');
  const { size, status, disabled, variant, id } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const texts = useComponentLocale('TimePicker', DEFAULT_LOCALE, locale);
  const s = FIELD_SIZES[size];
  const boxRef = useRef(null);
  const inputRef = useRef(null);

  const change = (next) => {
    setValue(next);
    onChange?.(next, next ? formatTime(parseValue(next), { showSeconds, use12Hours, am: texts.am, pm: texts.pm }) : '');
  };

  const clearable = allowClear && value && !disabled && !readOnly;

  return (
    <span
      ref={boxRef}
      onClick={() => inputRef.current?.focus()}
      {...slot('root', cx('group/field flex w-full cursor-text items-center gap-2', s.h, s.px, s.text, fieldBox({ status, disabled, variant, rounded: 'rounded-md' })))}
    >
      <TimeInput
        value={value}
        onCommit={change}
        showSeconds={showSeconds}
        use12Hours={use12Hours}
        hourStep={hourStep}
        minuteStep={minuteStep}
        secondStep={secondStep}
        min={min}
        max={max}
        disabledTime={disabledTime}
        texts={texts}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder ?? texts.placeholder}
        id={id}
        anchorRef={boxRef}
        inputRef={inputRef}
        slot={slot}
        renderExtraFooter={renderExtraFooter}
        inputProps={{ 'aria-invalid': status === 'error' || undefined, ...rest }}
      />
      <Clock aria-hidden="true" {...slot('suffix', clockClass(clearable))} />
      {clearable && (
        <ClearButton
          slot={slot}
          label={texts.clear}

          onClick={(e) => {
            e.stopPropagation();
            change(null);
            inputRef.current?.focus();
          }}
        />
      )}
    </span>
  );
}

TimePicker.RangePicker = TimeRangePicker;

export { TimeRangePicker };
export default TimePicker;
