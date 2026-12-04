import { useRef } from 'react';
import { Clock } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { HEIGHT, ROUNDED, cx, unless } from '../../lib/cx.js';
import { FIELD_SIZES, fieldBox, fullWidthUnless, useControlled, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { formatTime, parseValue } from './time.js';
import TimeInput from './TimeInput.jsx';
import { ClearButton, clockClass } from './shared.jsx';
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
 */
function TimePicker({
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
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  variant: variantProp,
  className,
  locale,
  ...rest
}) {
  const { Clock } = useIcons(ICONS);
  const { size, status, disabled, variant, id } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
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
      className={cx(
        'group/field flex cursor-text items-center gap-2',
        fullWidthUnless(className),
        unless(className, s.h, HEIGHT),
        s.px,
        s.text,
        fieldBox({ status, disabled, variant, rounded: unless(className, 'rounded-md', ROUNDED) }),
        className
      )}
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
        inputProps={{ 'aria-invalid': status === 'error' || undefined, ...rest }}
      />
      <Clock aria-hidden="true" className={clockClass(clearable)} />
      {clearable && (
        <ClearButton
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
