import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { toNumber } from '@klaveriuzent/essential-ui-core/InputNumber/toNumber.js';
import { FIELD_SIZES, addonClass, fieldBox, innerInput, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronUp, Minus, Plus };

/** Parts of an InputNumber (classNames / styles keys; data-slot="input-number-<part>"). */
export type InputNumberPart = 'root' | 'box' | 'input' | 'prefix' | 'decrease' | 'increase' | 'controls' | 'addon-before' | 'addon-after';

export interface InputNumberProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step' | 'className' | 'style' | 'disabled'>,
    FieldBaseProps,
    PartProps<InputNumberPart> {
  /** Value (controlled); null = empty. Numeric strings ("5", "2,5") from an API are read as numbers */
  value?: number | string | null;
  /** Starting value (uncontrolled). @default null */
  defaultValue?: number | string | null;
  /** Receives a number, or null when empty */
  onChange?: (value: number | null) => void;
  /** Lowest value. @default -Infinity */
  min?: number;
  /** Highest value. @default Infinity */
  max?: number;
  /** Increment of buttons & arrow keys. @default 1 */
  step?: number | string;
  /** Decimal places */
  precision?: number;
  /** Show the step buttons. @default true */
  controls?: boolean;
  /** sides: − / + buttons always visible at both ends, the number centered; stacked: small ▲▼ buttons at the right, shown on hover. @default 'sides' */
  controlsLayout?: 'sides' | 'stacked';
  /** Text/icon inside the box */
  prefix?: ReactNode;
  /** Grey box outside, on the left */
  addonBefore?: ReactNode;
  /** Grey box outside, on the right */
  addonAfter?: ReactNode;
  /** Text shown while the field is not being typed in, e.g. thousands dots or a unit; while typing the plain number shows */
  formatter?: (text: string) => string;
  /** Reads typed text back into a number; pair it with formatter when the text holds more than digits */
  parser?: (text: string) => string | number;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'InputNumber'>;
}

const toText = (n: number | null, precision: number | undefined) => (n === null || n === undefined || Number.isNaN(n) ? '' : precision !== undefined ? n.toFixed(precision) : String(n));

/**
 * Number input. onChange receives the number (or null when empty).
 *
 * @param {number|null} value
 * @param {number} defaultValue
 * @param {(value: number|null) => void} onChange
 * @param {number} min
 * @param {number} max
 * @param {number} step
 * @param {number} precision   decimal places
 * @param {boolean} controls   show the step buttons
 * @param {'sides'|'stacked'} controlsLayout   sides (default): − and + buttons always visible at both
 *                             ends, the number centered; stacked: small ▲ / ▼ at the right, shown on hover
 * @param {(text: string) => string} formatter   text shown while the field is not focused, e.g. thousands
 *                             separators or a unit; while typing the plain number shows
 * @param {(text: string) => string|number} parser   reads typed text back into a number (pair it with formatter
 *                             when the typed text may hold more than digits)
 * @param {object} classNames / styles   class / style per part: root, box, input, prefix, decrease, increase,
 *                             controls (the stacked buttons), addon-before, addon-after (data-slot="input-number-<part>")
 * Other props (name, aria-*, ...) reach the native <input>. Defaults for every InputNumber can come from
 * <ConfigProvider components={{ InputNumber: {...} }}>.
 */
const DEFAULT_LOCALE = { increase: 'Increase', decrease: 'Decrease' };

export default function InputNumber(props: InputNumberProps) {
  const {
    locale: localeProp,
    value: valueProp,
    defaultValue = null,
    onChange,
    min = -Infinity,
    max = Infinity,
    step = 1,
    precision,
    controls = true,
    controlsLayout = 'sides',
    formatter,
    parser,
    prefix,
    addonBefore,
    addonAfter,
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
    onFocus,
    onBlur,
    onKeyDown,
    ...rest // reaches the native <input>
  } = useComponentProps('InputNumber', props);
  const { ChevronDown, ChevronUp, Minus, Plus } = useIcons(ICONS);
  const locale = useComponentLocale('InputNumber', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('InputNumber');
  const { size, disabled, status, id, variant } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
  const [rawValue, setValue] = useControlled<number | string | null>(valueProp, defaultValue);
  const value = toNumber(rawValue);
  const [text, setText] = useState(() => toText(value, precision));
  const [focused, setFocused] = useState(false);
  const s = FIELD_SIZES[size];
  const slot = slots('input-number', { className, style, classNames, styles });

  // Show the formatted value whenever it changes from outside (and we are not typing).
  useEffect(() => {
    if (!focused) setText(toText(value, precision));
  }, [value, precision, focused]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const round = (n: number) => (precision !== undefined ? Number(n.toFixed(precision)) : Number(n.toFixed(10)));
  const parse = (t: string) => (parser ? Number(parser(t)) : Number(t.replace(',', '.')));

  const commit = (n: number | null) => {
    const next = n === null ? null : round(clamp(n));
    if (next !== value) {
      setValue(next);
      onChange?.(next);
    }
    return next;
  };

  const onText = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    if (!parser && !/^-?\d*[.,]?\d*$/.test(t)) return; // digits, one separator, optional minus
    setText(t);
    const n = parse(t);
    if (t === '' || t === '-') commit(null);
    else if (!Number.isNaN(n) && n >= min && n <= max) commit(n);
  };

  // Typed text -> clamped, rounded value (on blur and Enter). Shows the stored value afterwards.
  const commitText = () => {
    const n = parse(text);
    const next = commit(text === '' || text === '-' || Number.isNaN(n) ? null : n);
    setText(toText(next, precision));
  };

  const stepBy = (dir: number) => {
    if (disabled) return;
    const next = commit((value ?? 0) + dir * Number(step));
    setText(toText(next, precision));
  };

  const hasAddon = !!(addonBefore || addonAfter);
  const radius = addonBefore && addonAfter ? 'rounded-none' : addonBefore ? 'rounded-r-md' : addonAfter ? 'rounded-l-md' : 'rounded-md';
  const showControls = controls && !disabled;
  const sides = showControls && controlsLayout !== 'stacked';
  const stacked = showControls && controlsLayout === 'stacked';
  const sideButton = (dir: 1 | -1) => {
    const Icon = dir > 0 ? Plus : Minus;
    const atLimit = value !== null && (dir > 0 ? value >= max : value <= min);
    return (
      <button
        type="button"
        tabIndex={-1}
        aria-label={dir > 0 ? locale.increase : locale.decrease}
        disabled={atLimit}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => stepBy(dir)}
        {...slot(
          dir > 0 ? 'increase' : 'decrease',
          cx(
            'flex h-full shrink-0 cursor-pointer items-center justify-center border-line text-ink/65 transition-colors hover:bg-black/5 hover:text-primary dark:hover:text-primary-light disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent dark:border-line-dark dark:text-ink-dark/65 dark:hover:bg-white/10',
            { small: 'w-6', middle: 'w-8', large: 'w-10' }[size] ?? 'w-8',
            dir > 0 ? 'border-l' : 'border-r'
          )
        )}
      >
        <Icon className={size === 'small' ? 'size-3' : 'size-3.5'} strokeWidth={2.5} />
      </button>
    );
  };
  const box = (
    <span
      {...slot(
        'box',
        cx('group/field relative flex w-full items-center gap-2 overflow-hidden', s.h, sides ? null : stacked ? s.pl : s.px, s.text, fieldBox({ status, disabled, variant, rounded: radius }))
      )}
    >
      {sides && sideButton(-1)}
      {prefix && <span {...slot('prefix', 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>{prefix}</span>}
      <input
        id={id}
        inputMode="decimal"
        role="spinbutton"
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuenow={value ?? undefined}
        aria-invalid={status === 'error' || undefined}
        // the formatted text while not typing; the plain number while focused
        value={formatter && !focused ? formatter(text) : text}
        placeholder={placeholder}
        disabled={disabled}
        onChange={onText}
        {...slot('input', cx(innerInput, sides && 'text-center tabular-nums'))}
        {...rest}
        // the app's own handlers run too, instead of replacing these
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          commitText();
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            stepBy(1);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            stepBy(-1);
          } else if (e.key === 'Enter') {
            commitText(); // an out-of-range number is clamped before a form submits
          }
          onKeyDown?.(e);
        }}
      />
      {sides && sideButton(1)}
      {stacked && (
        <span
          {...slot(
            'controls',
            'flex h-full w-6 shrink-0 flex-col border-l border-line opacity-0 transition-opacity group-hover/field:opacity-100 group-focus-within/field:opacity-100 dark:border-line-dark [@media(hover:none)]:opacity-100'
          )}
        >
          {(
            [
              [1, ChevronUp, locale.increase, 'increase'],
              [-1, ChevronDown, locale.decrease, 'decrease'],
            ] as const
          ).map(([dir, Icon, label, part]) => (
            <button
              key={label}
              type="button"
              tabIndex={-1}
              aria-label={label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => stepBy(dir)}
              {...slot(
                part,
                'flex flex-1 cursor-pointer items-center justify-center text-ink/65 dark:text-ink-dark/65 first:border-b first:border-line hover:bg-black/5 hover:text-primary dark:hover:bg-white/10 dark:hover:text-primary-light dark:first:border-line-dark'
              )}
            >
              <Icon className="size-3" />
            </button>
          ))}
        </span>
      )}
    </span>
  );

  if (!hasAddon) return <span {...slot('root', 'inline-flex w-full')}>{box}</span>;
  return (
    <div {...slot('root', cx('flex w-full', s.text))}>
      {addonBefore && <span {...slot('addon-before', cx(addonClass, s.h, 'rounded-l-md border-r-0'))}>{addonBefore}</span>}
      {box}
      {addonAfter && <span {...slot('addon-after', cx(addonClass, s.h, 'rounded-r-md border-l-0'))}>{addonAfter}</span>}
    </div>
  );
}
