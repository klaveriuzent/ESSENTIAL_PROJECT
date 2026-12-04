import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';
import { toNumber } from './toNumber.js';
import { FIELD_SIZES, addonClass, fieldBox, fullWidthUnless, innerInput, useControlled, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronUp, Minus, Plus };

const toText = (n, precision) => (n === null || n === undefined || Number.isNaN(n) ? '' : precision !== undefined ? n.toFixed(precision) : String(n));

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
 */
const DEFAULT_LOCALE = { increase: 'Increase', decrease: 'Decrease' };

export default function InputNumber({ locale: localeProp,
  value: valueProp,
  defaultValue = null,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  precision,
  controls = true,
  controlsLayout = 'sides',
  prefix,
  addonBefore,
  addonAfter,
  placeholder,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  variant: variantProp,
  className,
  onFocus,
  onBlur,
  onKeyDown,
  ...rest
}) {
  const { ChevronDown, ChevronUp, Minus, Plus } = useIcons(ICONS);
  const locale = useComponentLocale('InputNumber', DEFAULT_LOCALE, localeProp);
  const { size, disabled, status, id, variant } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
  const [rawValue, setValue] = useControlled(valueProp, defaultValue);
  const value = toNumber(rawValue);
  const [text, setText] = useState(() => toText(value, precision));
  const [focused, setFocused] = useState(false);
  const s = FIELD_SIZES[size];

  // Show the formatted value whenever it changes from outside (and we are not typing).
  useEffect(() => {
    if (!focused) setText(toText(value, precision));
  }, [value, precision, focused]);

  const clamp = (n) => Math.min(max, Math.max(min, n));
  const round = (n) => (precision !== undefined ? Number(n.toFixed(precision)) : Number(n.toFixed(10)));

  const commit = (n) => {
    const next = n === null ? null : round(clamp(n));
    if (next !== value) {
      setValue(next);
      onChange?.(next);
    }
    return next;
  };

  const onText = (e) => {
    const t = e.target.value;
    if (!/^-?\d*[.,]?\d*$/.test(t)) return; // digits, one separator, optional minus
    setText(t);
    const n = Number(t.replace(',', '.'));
    if (t === '' || t === '-') commit(null);
    else if (!Number.isNaN(n) && n >= min && n <= max) commit(n);
  };

  // Typed text -> clamped, rounded value (on blur and Enter). Shows the stored value afterwards.
  const commitText = () => {
    const n = Number(text.replace(',', '.'));
    const next = commit(text === '' || text === '-' || Number.isNaN(n) ? null : n);
    setText(toText(next, precision));
  };

  const stepBy = (dir) => {
    if (disabled) return;
    const next = commit((value ?? 0) + dir * Number(step));
    setText(toText(next, precision));
  };

  const radius = addonBefore && addonAfter ? 'rounded-none' : addonBefore ? 'rounded-r-md' : addonAfter ? 'rounded-l-md' : 'rounded-md';
  const showControls = controls && !disabled;
  const sides = showControls && controlsLayout !== 'stacked';
  const stacked = showControls && controlsLayout === 'stacked';
  const sideButton = (dir) => {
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
        className={cx(
          'flex h-full shrink-0 cursor-pointer items-center justify-center border-line text-ink/65 transition-colors hover:bg-black/5 hover:text-primary dark:hover:text-primary-light disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent dark:border-line-dark dark:text-ink-dark/65 dark:hover:bg-white/10',
          { small: 'w-6', middle: 'w-8', large: 'w-10' }[size] ?? 'w-8',
          dir > 0 ? 'border-l' : 'border-r'
        )}
      >
        <Icon className={size === 'small' ? 'size-3' : 'size-3.5'} strokeWidth={2.5} />
      </button>
    );
  };
  const box = (
    <span
      className={cx('group/field relative flex w-full items-center gap-2 overflow-hidden', s.h, sides ? null : stacked ? s.pl : s.px, s.text, fieldBox({ status, disabled, variant, rounded: radius }))}
    >
      {sides && sideButton(-1)}
      {prefix && <span className="flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4">{prefix}</span>}
      <input
        id={id}
        inputMode="decimal"
        role="spinbutton"
        aria-valuemin={Number.isFinite(min) ? min : undefined}
        aria-valuemax={Number.isFinite(max) ? max : undefined}
        aria-valuenow={value ?? undefined}
        aria-invalid={status === 'error' || undefined}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        onChange={onText}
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
        className={cx(innerInput, sides && 'text-center tabular-nums')}
      />
      {sides && sideButton(1)}
      {stacked && (
        <span className="flex h-full w-6 shrink-0 flex-col border-l border-line opacity-0 transition-opacity group-hover/field:opacity-100 group-focus-within/field:opacity-100 dark:border-line-dark [@media(hover:none)]:opacity-100">
          {[
            [1, ChevronUp, locale.increase],
            [-1, ChevronDown, locale.decrease],
          ].map(([dir, Icon, label]) => (
            <button
              key={label}
              type="button"
              tabIndex={-1}
              aria-label={label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => stepBy(dir)}
              className="flex flex-1 cursor-pointer items-center justify-center text-ink/65 dark:text-ink-dark/65 first:border-b first:border-line hover:bg-black/5 hover:text-primary dark:hover:bg-white/10 dark:hover:text-primary-light dark:first:border-line-dark"
            >
              <Icon className="size-3" />
            </button>
          ))}
        </span>
      )}
    </span>
  );

  if (!addonBefore && !addonAfter) return <span className={cx('inline-flex', fullWidthUnless(className), className)}>{box}</span>;
  return (
    <div className={cx('flex', fullWidthUnless(className), s.text, className)}>
      {addonBefore && <span className={cx(addonClass, s.h, 'rounded-l-md border-r-0')}>{addonBefore}</span>}
      {box}
      {addonAfter && <span className={cx(addonClass, s.h, 'rounded-r-md border-l-0')}>{addonAfter}</span>}
    </div>
  );
}
