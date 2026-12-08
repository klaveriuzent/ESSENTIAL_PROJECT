import { useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { markValues, normalize, percentOf, snap, stepFrom } from '@klaveriuzent/essential-ui-core/Slider/sliderUtils.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';

/** Parts of a Slider (classNames / styles keys; data-slot="slider-<part>"). */
export type SliderPart = 'root' | 'rail' | 'track' | 'dot' | 'handle' | 'tooltip' | 'mark';

/** A slider value: a number, or [start, end] with `range`. */
export type SliderValue = number | [number, number];

/** A mark with its own style. */
export interface SliderMark {
  /** Text under the rail */
  label: ReactNode;
  /** Style of the label */
  style?: CSSProperties;
}

/** Labels under the rail, keyed by value: { 0: '0', 50: { label: 'Half', style } }. */
export type SliderMarks = Record<number | string, ReactNode | SliderMark>;

/** The value bubble above a handle. */
export interface SliderTooltip {
  /** Text of the bubble; null = no bubble */
  formatter?: (value: number) => ReactNode;
  /** true = always shown, false = never */
  open?: boolean;
}

export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'children' | 'aria-label'>,
    PartProps<SliderPart> {
  /** Value (controlled); [start, end] with range */
  value?: SliderValue;
  /** Value at the start (uncontrolled); [start, end] with range. @default min / [min, min] */
  defaultValue?: SliderValue;
  /** Called on every move */
  onChange?: (value: SliderValue) => void;
  /** Called once when the drag ends or after a key press; good for reloading data */
  onChangeComplete?: (value: SliderValue) => void;
  /** Two handles for a start–end range. @default false */
  range?: boolean;
  /** Lowest value. @default 0 */
  min?: number;
  /** Highest value. @default 100 */
  max?: number;
  /** Value increment; null = only the marks can be picked. @default 1 */
  step?: number | null;
  /** Labels under the rail at given values; the drag also snaps to them */
  marks?: SliderMarks;
  /** Fill the rail up to the value; false = the handle only. @default true */
  included?: boolean;
  /** Value bubble above the handle while hovered, focused or dragged. formatter sets its text (null = no bubble), open: true = always shown. false = no bubble */
  tooltip?: SliderTooltip | false;
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Disabled; can be set once on Form. @default false */
  disabled?: boolean;
  /** Name for screen readers; range: one text or [start, end] */
  'aria-label'?: string | [string, string];
}

const same = (a: SliderValue, b: SliderValue) => (Array.isArray(a) ? Array.isArray(b) && a[0] === b[0] && a[1] === b[1] : a === b);
const markLabel = (m: ReactNode | SliderMark): ReactNode => (m && typeof m === 'object' && 'label' in m ? m.label : m);

/**
 * Pick a number (or a start-end range) by dragging along a rail.
 * onChange receives the number, or [start, end] when `range`.
 *
 * @param {number|number[]} value
 * @param {number|number[]} defaultValue
 * @param {(value) => void} onChange            on every move
 * @param {(value) => void} onChangeComplete    once, when the drag ends or after a key press
 * @param {boolean} range        two handles, value is [start, end]
 * @param {number} min           default 0
 * @param {number} max           default 100
 * @param {number|null} step     default 1; null = only the marks can be picked
 * @param {object} marks         { [value]: ReactNode | { label, style } }: labels under the rail
 * @param {boolean} included     fill the rail up to the value (default true)
 * @param {false|{formatter?, open?}} tooltip   bubble above the handle while hovered, focused or
 *                               dragged; formatter(value) sets its text (null hides it), open forces it
 * @param {'default'|'small'} size
 * @param {object} classNames / styles   class / style per part: root, rail (the grey line), track (the
 *                               filled part), dot (a mark's dot on the rail), handle, tooltip, mark (a
 *                               label under the rail)
 * Other props (data-*, title, ...) reach the root. Defaults for every Slider can come from
 * <ConfigProvider components={{ Slider: {...} }}>.
 */
export default function Slider(props: SliderProps) {
  const {
    value: valueProp,
    defaultValue,
    onChange,
    onChangeComplete,
    range = false,
    min = 0,
    max = 100,
    step = 1,
    marks,
    included = true,
    tooltip,
    size = 'default',
    disabled: _disabled,
    id: idProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('Slider', props);
  const preset = useFieldPreset('Slider');
  const field = useFieldProps({ disabled: props.disabled, id: idProp, preset });
  const disabled = field.disabled;
  const slot = slots('slider', { className, style, classNames, styles });
  const [raw, setRaw] = useControlled(valueProp, defaultValue);
  const value = normalize(raw, { range, min });
  const values: number[] = Array.isArray(value) ? value : [value];

  const marksList = useMemo(() => markValues(marks, min, max), [marks, min, max]);
  const grid = { min, max, step, marks: marksList };

  const railRef = useRef<HTMLDivElement>(null);
  const handleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const latest = useRef<SliderValue>(value);
  latest.current = value;
  const [drag, setDrag] = useState<number | null>(null); // index of the handle being dragged
  const [hover, setHover] = useState<number | null>(null);
  const [focusRing, setFocusRing] = useState<number | null>(null); // keyboard-focused handle

  const formatter: ((v: number) => ReactNode) | null = tooltip === false ? null : tooltip?.formatter === undefined ? (v) => v : tooltip.formatter;
  const small = size === 'small';

  /** Moves handle i to v (kept on its side of the other handle) and reports the change. */
  const update = (i: number, v: number) => {
    let next: SliderValue = v;
    const cur = latest.current;
    // with `range` the value is always a [start, end] pair (normalize)
    if (range && Array.isArray(cur)) {
      const pair: [number, number] = [...cur];
      pair[i] = i === 0 ? Math.min(v, pair[1]) : Math.max(v, pair[0]);
      next = pair;
    }
    if (same(next, latest.current)) return;
    latest.current = next;
    setRaw(next);
    onChange?.(next);
  };

  const valueAt = (clientX: number) => {
    // the rail is mounted while pointer events run
    const r = railRef.current!.getBoundingClientRect();
    const ratio = r.width ? Math.min(1, Math.max(0, (clientX - r.left) / r.width)) : 0;
    return snap(min + ratio * (max - min), grid);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault(); // no text selection; focus is moved to the handle below
    const v = valueAt(e.clientX);
    let i = 0;
    if (range && Array.isArray(latest.current)) {
      const [a, b] = latest.current;
      // nearest handle; when both sit on the same spot, the side of the click decides
      i = Math.abs(v - a) < Math.abs(v - b) ? 0 : Math.abs(v - a) > Math.abs(v - b) ? 1 : v > b ? 1 : 0;
    }
    update(i, v);
    setDrag(i);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    handleRefs.current[i]?.focus({ preventScroll: true });
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (drag !== null) update(drag, valueAt(e.clientX));
  };

  const endDrag = () => {
    if (drag === null) return;
    setDrag(null);
    onChangeComplete?.(latest.current);
  };

  const onKeyDown = (i: number) => (e: KeyboardEvent<HTMLDivElement>) => {
    const v = values[i];
    const moves: Partial<Record<string, () => number>> = {
      ArrowRight: () => stepFrom(v, 1, grid),
      ArrowUp: () => stepFrom(v, 1, grid),
      ArrowLeft: () => stepFrom(v, -1, grid),
      ArrowDown: () => stepFrom(v, -1, grid),
      PageUp: () => stepFrom(v, 10, grid),
      PageDown: () => stepFrom(v, -10, grid),
      Home: () => min,
      End: () => max,
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const before = latest.current;
    update(i, move());
    if (!same(before, latest.current)) onChangeComplete?.(latest.current);
  };

  const [startPct, endPct] = range ? [percentOf(values[0], min, max), percentOf(values[1], min, max)] : [0, percentOf(values[0], min, max)];
  const inTrack = (v: number) => included && v >= (range ? values[0] : min) && v <= values[values.length - 1];
  const labels = Array.isArray(ariaLabel) ? ariaLabel : range ? [ariaLabel ? `${ariaLabel} (min)` : 'Minimum', ariaLabel ? `${ariaLabel} (max)` : 'Maximum'] : [ariaLabel];

  return (
    <div
      {...rest}
      {...slot('root', cx('group relative block w-full touch-none select-none', small ? 'px-1.5 py-2' : 'px-2 py-2.5', disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'))}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div ref={railRef} className="relative h-1">
        <div {...slot('rail', cx('absolute inset-0 rounded-full bg-black/[0.06] transition-colors dark:bg-white/15', !disabled && 'group-hover:bg-black/10 dark:group-hover:bg-white/20'))} />
        {included && (
          <div
            {...slot('track', cx('absolute inset-y-0 rounded-full transition-colors', disabled ? 'bg-ink/25 dark:bg-ink-dark/30' : 'bg-primary/70 group-hover:bg-primary'), {
              left: `${startPct}%`,
              width: `${endPct - startPct}%`,
            })}
          />
        )}

        {marksList.map((m) => (
          <span
            key={m}
            {...slot(
              'dot',
              cx(
                'absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface dark:bg-surface-dark',
                inTrack(m) ? (disabled ? 'border-ink/30' : 'border-primary/70') : 'border-line dark:border-line-dark'
              ),
              { left: `${percentOf(m, min, max)}%` }
            )}
          />
        ))}

        {values.map((v, i) => {
          const text = formatter ? formatter(v) : null;
          const open = (tooltip === false ? undefined : tooltip?.open) ?? (drag === i || hover === i || focusRing === i);
          return (
            <div
              key={i}
              ref={(el) => {
                handleRefs.current[i] = el;
              }}
              role="slider"
              id={i === 0 ? field.id : undefined}
              tabIndex={disabled ? -1 : 0}
              aria-label={labels[i]}
              aria-labelledby={labels[i] ? undefined : (ariaLabelledby ?? field.labelId)}
              aria-valuemin={range && i === 1 ? values[0] : min}
              aria-valuemax={range && i === 0 ? values[1] : max}
              aria-valuenow={v}
              aria-valuetext={typeof text === 'string' || typeof text === 'number' ? String(text) : undefined}
              aria-orientation="horizontal"
              aria-disabled={disabled || undefined}
              onKeyDown={disabled ? undefined : onKeyDown(i)}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && setFocusRing(i)}
              onBlur={() => setFocusRing((f) => (f === i ? null : f))}
              {...slot(
                'handle',
                cx(
                  'absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-surface shadow-sm transition-[box-shadow] outline-none dark:bg-surface-dark',
                  small ? 'size-3' : 'size-3.5',
                  disabled ? 'border-ink/30 dark:border-ink-dark/40' : 'border-primary focus-visible:ring-4 focus-visible:ring-primary/25',
                  !disabled && (drag === i || hover === i) && 'ring-4 ring-primary/15'
                ),
                { left: `${percentOf(v, min, max)}%` }
              )}
            >
              {open && text !== null && text !== undefined && text !== '' && (
                <span
                  {...slot(
                    'tooltip',
                    'pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 rounded-md bg-neutral-800 px-2 py-1 text-xs font-medium whitespace-nowrap text-white shadow-md dark:bg-neutral-600'
                  )}
                >
                  {text}
                  {/* the arrow takes the bubble's color, also when classNames.tooltip changes it */}
                  <span className="absolute top-full left-1/2 size-2 -translate-x-1/2 -translate-y-1 rotate-45 bg-inherit" />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {marksList.length > 0 && (
        <div className={cx('relative h-5', small ? 'mt-2' : 'mt-2.5')}>
          {marksList.map((m) => {
            const mark = marks?.[m] ?? marks?.[String(m)];
            return (
              <span
                key={m}
                {...slot(
                  'mark',
                  cx(
                    'absolute top-0 -translate-x-1/2 text-xs whitespace-nowrap',
                    inTrack(m) || (!included && values.includes(m)) ? 'text-ink/85 dark:text-ink-dark/85' : 'text-ink/65 dark:text-ink-dark/65'
                  ),
                  { left: `${percentOf(m, min, max)}%`, ...(mark && typeof mark === 'object' && 'label' in mark ? mark.style : null) }
                )}
              >
                {markLabel(mark)}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
