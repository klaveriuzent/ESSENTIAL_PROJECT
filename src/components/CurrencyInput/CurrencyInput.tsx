import { useEffect, useRef, useState } from 'react';
import Input from '../Input/Input.tsx';
import { formatAmount, formatTyping, positionAfter, significantBefore } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { useFormatLocale } from '../ConfigProvider/context.ts';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useFieldPreset, useFieldProps } from '../Form/context.ts';

/**
 * Money input that formats while you type ("1.250.000") and hands back the plain number. Defaults
 * follow rupiah: prefix "Rp", dot for thousands, no decimals.
 *
 * @param {number|null} value / defaultValue
 * @param {(value: number|null) => void} onChange   the number, or null when empty
 * @param {React.ReactNode} prefix     default "Rp"; null hides it
 * @param {number} precision           decimal places, default 0
 * @param {string} groupSeparator      default "."
 * @param {string} decimalSeparator    default ","
 * @param {number} min / max           applied when the field loses focus
 * @param {boolean} allowNegative
 * Other Input props (size, status, variant, disabled, placeholder, addonAfter, allowClear, ...) work too.
 * @param {object} classNames / styles   the Input parts: root, box, input, prefix, suffix, clear, addon-before,
 *                                       addon-after (they carry data-slot="input-<part>", as in Input)
 * Defaults for every CurrencyInput can come from <ConfigProvider components={{ CurrencyInput: {...} }}>
 * (an Input preset applies too, underneath).
 */
export default function CurrencyInput(props) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    prefix: prefixProp,
    precision = 0,
    groupSeparator: groupProp,
    decimalSeparator: decimalProp,
    min,
    max,
    allowNegative = false,
    onBlur,
    size: _size, // resolved below, so a preset size sits under the Form size
    disabled: _disabled,
    variant: _variant,
    ...rest
  } = useComponentProps('CurrencyInput', props);
  const preset = useFieldPreset('CurrencyInput');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  // defaults: the ConfigProvider locale's money format, else rupiah (Rp, 1.250.000,50)
  const fmt = useFormatLocale();
  const prefix = prefixProp === undefined ? (fmt.currencySymbol ?? 'Rp') : prefixProp;
  const groupSeparator = groupProp ?? fmt.groupSeparator ?? '.';
  const decimalSeparator = decimalProp ?? fmt.decimalSeparator ?? ',';
  const opts = { group: groupSeparator, decimal: decimalSeparator, precision, allowNegative };
  const controlled = valueProp !== undefined;
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ? valueProp : inner;
  const [text, setText] = useState(() => formatAmount(value, opts));
  const ref = useRef(null);
  const caret = useRef(null);

  // a new value from outside (not the one being typed) replaces the text
  useEffect(() => {
    if (formatTyping(text, opts).value !== (value ?? null)) setText(formatAmount(value, opts));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps -- only outside value changes matter

  // put the caret back after the same digit once separators were added / removed
  useEffect(() => {
    if (caret.current === null || !ref.current) return;
    ref.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const emit = (next) => {
    if (!controlled) setInner(next);
    if (next !== (value ?? null)) onChange?.(next);
  };

  const change = (e) => {
    const el = e.target;
    const digitsBefore = significantBefore(el.value, el.selectionStart ?? el.value.length, decimalSeparator);
    const { text: next, value: n } = formatTyping(el.value, opts);
    setText(next);
    caret.current = positionAfter(next, digitsBefore, decimalSeparator);
    emit(n);
  };

  const blur = (e) => {
    let n = formatTyping(text, opts).value;
    if (n !== null) {
      if (min !== undefined) n = Math.max(min, n);
      if (max !== undefined) n = Math.min(max, n);
    }
    setText(formatAmount(n, opts));
    emit(n);
    onBlur?.(e);
  };

  return (
    <Input
      {...rest}
      size={size}
      disabled={disabled}
      variant={variant}
      ref={ref}
      inputMode={precision > 0 ? 'decimal' : 'numeric'}
      prefix={prefix === null ? undefined : <span className="text-sm text-ink/65 dark:text-ink-dark/65">{prefix}</span>}
      value={text}
      onChange={change}
      onBlur={blur}
    />
  );
}
