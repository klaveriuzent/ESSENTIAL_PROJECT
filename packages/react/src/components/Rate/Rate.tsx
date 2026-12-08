import { useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { fillOf, snapValue, stepValue, valueAt } from '@klaveriuzent/essential-ui-core/Rate/rateUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentSize } from '../Form/context.ts';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

/** Parts of a Rate (classNames / styles keys; data-slot="rate-<part>"). */
export type RatePart = 'root' | 'item';

/** What a function `character` receives: the star's index (0-based) and the value shown. */
export interface RateCharacterInfo {
  index: number;
  value: number;
}

export interface RateProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children' | 'color'>,
    PartProps<RatePart> {
  /** Number of stars. @default 5 */
  count?: number;
  /** Value (controlled) */
  value?: number;
  /** Value at the start (uncontrolled). @default 0 */
  defaultValue?: number;
  /** Receives the number of stars */
  onChange?: (value: number) => void;
  /** Value under the pointer */
  onHoverChange?: (value: number | undefined) => void;
  /** Half stars (click the left half). @default false */
  allowHalf?: boolean;
  /** Click the same value again to clear it. @default true */
  allowClear?: boolean;
  /** Symbol instead of the star */
  character?: ReactNode | ((info: RateCharacterInfo) => ReactNode);
  /** Hint per star */
  tooltips?: string[];
  /** Only shows the value. @default false */
  readOnly?: boolean;
  /** Disabled; can be set once on Form. @default false */
  disabled?: boolean;
  /** Size. @default 'middle' */
  size?: ComponentSize;
  /** Filled color (a CSS color); default amber */
  color?: string;
  /** Name for screen readers */
  'aria-label'?: string;
}

/** Filled star (24x24), colored with currentColor. */
function Star() {
  return (
    <svg viewBox="0 0 24 24" className="block size-[1em]" fill="currentColor" aria-hidden="true">
      <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z" />
    </svg>
  );
}

const SIZES: Record<ComponentSize, string> = { small: 'text-base gap-0.5', middle: 'text-xl gap-1', large: 'text-3xl gap-1.5' };

/**
 * Star rating, e.g. evaluating a vendor's quality, delivery and price.
 *
 * @param {number} count           number of stars (default 5)
 * @param {number} value / defaultValue
 * @param {(value: number) => void} onChange
 * @param {(value: number|undefined) => void} onHoverChange
 * @param {boolean} allowHalf      half stars (click the left half of a star)
 * @param {boolean} allowClear     clicking the current value again clears it (default true)
 * @param {ReactNode|((info: { index, value }) => ReactNode)} character   your own symbol instead of the star
 * @param {string[]} tooltips      hint per star, e.g. ['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']
 * @param {boolean} disabled
 * @param {boolean} readOnly       shows the value, not changeable, still focusable
 * @param {'small'|'middle'|'large'} size
 * @param {string} color           filled color (any CSS color); default amber
 * @param {object} classNames / styles   class / style per part: root, item (one star)
 * Other props (data-*, title, ...) reach the root. Defaults for every Rate can come from
 * <ConfigProvider components={{ Rate: {...} }}>.
 */
export default function Rate(props: RateProps) {
  const {
    count = 5,
    value: valueProp,
    defaultValue = 0,
    onChange,
    onHoverChange,
    allowHalf = false,
    allowClear = true,
    character,
    tooltips,
    disabled: _disabled,
    readOnly = false,
    size = 'middle',
    color,
    id: idProp,
    className,
    style,
    autoFocus,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Rate', props);
  const preset = useFieldPreset('Rate');
  const field = useFieldProps({ disabled: props.disabled, id: idProp, preset });
  const slot = slots('rate', { className, style, classNames, styles });
  const disabled = field.disabled;
  const [raw, setRaw] = useControlled(valueProp, defaultValue);
  const value = snapValue(raw, allowHalf);
  const [hover, setHover] = useState<number | null>(null);
  const still = disabled || readOnly;
  const shown = hover ?? value;

  const setHoverValue = (v: number | null) => {
    if (v === hover) return;
    setHover(v);
    onHoverChange?.(v ?? undefined);
  };

  const commit = (v: number) => {
    const next = allowClear && v === value ? 0 : v;
    if (next === value) return;
    setRaw(next);
    onChange?.(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (still) return;
    const dir = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Partial<Record<string, 1 | -1>>)[e.key];
    let next: number | null = null;
    if (dir) next = stepValue(value, dir, { count, allowHalf });
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = count;
    else if (/^[0-9]$/.test(e.key) && Number(e.key) <= count) next = Number(e.key);
    if (next === null) return;
    e.preventDefault();
    if (next !== value) {
      setRaw(next);
      onChange?.(next);
    }
  };

  const filledStyle = color ? { color } : undefined;
  const label = (v: number) => tooltips?.[Math.ceil(v) - 1];

  return (
    <div
      {...rest}
      id={field.id}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : (ariaLabelledby ?? field.labelId)}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={value}
      aria-valuetext={label(value) ? `${value} / ${count}, ${label(value)}` : `${value} / ${count}`}
      aria-readonly={readOnly || undefined}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      onPointerLeave={() => !still && setHoverValue(null)}
      {...slot(
        'root',
        cx(
          'inline-flex items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-surface-dark',
          SIZES[size] ?? SIZES.middle,
          disabled && 'opacity-50'
        )
      )}
    >
      {Array.from({ length: count }, (_, i) => {
        const fill = fillOf(i, shown);
        const symbol = typeof character === 'function' ? character({ index: i, value: shown }) : (character ?? <Star />);
        const star = (
          <span
            key={i}
            onPointerMove={
              still
                ? undefined
                : (e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    setHoverValue(valueAt(i, (e.clientX - r.left) / r.width, allowHalf));
                  }
            }
            onClick={
              still
                ? undefined
                : (e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    commit(valueAt(i, (e.clientX - r.left) / r.width, allowHalf));
                  }
            }
            {...slot(
              'item',
              cx(
                'relative inline-flex leading-none transition-transform',
                still ? (disabled ? 'cursor-not-allowed' : 'cursor-default') : 'cursor-pointer',
                !still && hover !== null && Math.ceil(hover) === i + 1 && 'scale-110'
              )
            )}
          >
            {/* empty symbol underneath, the filled part on top clipped to 0 / 50 / 100% */}
            <span aria-hidden="true" className="text-black/[0.1] dark:text-white/15">
              {symbol}
            </span>
            <span
              className={cx('absolute inset-y-0 left-0 overflow-hidden', !color && 'text-amber-400')}
              style={{ width: `${fill * 100}%`, ...filledStyle }}
              aria-hidden="true"
            >
              {symbol}
            </span>
          </span>
        );
        return tooltips?.[i] && !still ? (
          <Tooltip key={i} title={tooltips[i]}>
            {star}
          </Tooltip>
        ) : (
          star
        );
      })}
    </div>
  );
}
