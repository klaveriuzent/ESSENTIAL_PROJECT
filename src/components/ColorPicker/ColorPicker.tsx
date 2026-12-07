import { useEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import Radio from '../Radio/Radio.tsx';
import { formatColor, hsvToRgb, parseColor, rgbToHsv, sameColor, toCss, withChannel } from '@klaveriuzent/essential-ui-core/ColorPicker/colorUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

const DEFAULT_LOCALE = {
  picker: 'Choose color',
  area: 'Saturation and brightness',
  saturation: 'Saturation',
  brightness: 'Brightness',
  hue: 'Hue',
  alpha: 'Opacity',
  clear: 'Clear',
  empty: 'No color',
  hex: 'HEX',
  rgb: 'RGB',
  hsb: 'HSB',
};

// light / dark squares behind transparent colors
const CHECKER = { backgroundImage: 'conic-gradient(#d4d4d4 25%, #fff 0 50%, #d4d4d4 0 75%, #fff 0)', backgroundSize: '8px 8px' };
// a red slash over white: "no color"
const EMPTY = { background: 'linear-gradient(to top right, transparent calc(50% - 1px), #dc3545 calc(50% - 1px), #dc3545 calc(50% + 1px), transparent calc(50% + 1px)), #fff' };
const HUES = 'linear-gradient(to right, #f00 0%, #ff0 16.66%, #0f0 33.33%, #0ff 50%, #00f 66.66%, #f0f 83.33%, #f00 100%)';
const SWATCH = { small: 'size-4', middle: 'size-5', large: 'size-6' };

/** Square showing a color over the checkerboard (or the "no color" slash). */
function Swatch({ color, className, style, ...rest }) {
  return (
    <span {...rest} className={cx('relative inline-block shrink-0 overflow-hidden rounded ring-1 ring-black/10 ring-inset dark:ring-white/15', className)} style={{ ...(color ? CHECKER : EMPTY), ...style }}>
      {color && <span className="absolute inset-0" style={{ background: toCss(color) }} />}
    </span>
  );
}

/** Dragging inside an element: calls onMove with the pointer position as 0..1 ratios, onEnd once released. */
function useDrag(onMove, onEnd) {
  const ref = useRef(null);
  const at = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const dragging = useRef(false);
  return {
    ref,
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.currentTarget.querySelector('[role=slider]')?.focus({ preventScroll: true });
      onMove(...at(e));
    },
    onPointerMove: (e) => dragging.current && onMove(...at(e)),
    onPointerUp: () => {
      if (!dragging.current) return;
      dragging.current = false;
      onEnd();
    },
    onPointerCancel: () => {
      dragging.current = false;
    },
  };
}

/** A horizontal track (hue or opacity) with a round thumb. */
function Track({ value, max, onChange, onEnd, background, label, valueText, checker, slot }) {
  const drag = useDrag((x) => onChange(x * max), onEnd);
  const keys = (e) => {
    const big = e.shiftKey ? 10 : 1;
    const unit = max / 100;
    const moves = { ArrowRight: unit * big, ArrowUp: unit * big, ArrowLeft: -unit * big, ArrowDown: -unit * big, PageUp: unit * 10, PageDown: -unit * 10 };
    let next;
    if (e.key in moves) next = value + moves[e.key];
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = max;
    else return;
    e.preventDefault();
    onChange(Math.min(max, Math.max(0, next)));
    onEnd();
  };
  return (
    <div {...drag} {...slot('track', 'relative h-3 cursor-pointer touch-none rounded-full', checker ? CHECKER : undefined)}>
      <div className="absolute inset-0 rounded-full ring-1 ring-black/10 ring-inset dark:ring-white/10" style={{ background }} />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
        aria-valuenow={Math.round(value)}
        aria-valuetext={valueText}
        onKeyDown={keys}
        className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.25),0_1px_3px_rgba(0,0,0,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
        style={{ left: `${(value / max) * 100}%` }}
      />
    </div>
  );
}

/** The panel: saturation / brightness area, hue and opacity tracks, inputs, presets. */
function Panel({ color, setColor, done, format, setFormat, disabledAlpha, presets, allowClear, onClear, locale, slot }) {
  const c = color ?? { h: 0, s: 0, v: 100, a: 1 };
  const rgb = hsvToRgb(c);
  const area = useDrag((x, y) => setColor({ ...c, s: x * 100, v: (1 - y) * 100 }), done);
  const [hexText, setHexText] = useState('');
  useEffect(() => setHexText(color ? formatColor(color, 'hex').slice(1) : ''), [color]);

  const areaKeys = (e) => {
    const big = e.shiftKey ? 10 : 1;
    const moves = { ArrowRight: ['s', big], ArrowLeft: ['s', -big], ArrowUp: ['v', big], ArrowDown: ['v', -big] };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const [key, d] = moves[e.key];
    setColor(withChannel(c, key, c[key] + d));
    done();
  };

  const num = (val, max, onValue, label) => (
    <InputNumber size="small" controls={false} min={0} max={max} precision={0} value={Math.round(val)} onChange={(v) => v !== null && (onValue(v), done())} aria-label={label} className="min-w-0 flex-1" />
  );
  const setRgb = (key, v) => {
    const hsv = rgbToHsv({ ...rgb, [key]: v });
    // a grey has no hue: keep the current one so the hue track does not jump to red
    setColor({ ...hsv, h: hsv.s === 0 ? c.h : hsv.h, a: c.a });
  };

  return (
    <div {...slot('panel', 'flex w-64 flex-col gap-3 p-3')}>
      <div
        {...area}
        {...slot('area', 'relative h-36 cursor-crosshair touch-none overflow-hidden rounded-md', {
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${c.h} 100% 50%)`,
        })}
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label={locale.area}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(c.s)}
          aria-valuetext={`${locale.saturation} ${Math.round(c.s)}%, ${locale.brightness} ${Math.round(c.v)}%`}
          onKeyDown={areaKeys}
          className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3),0_1px_3px_rgba(0,0,0,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
          style={{ left: `${c.s}%`, top: `${100 - c.v}%`, background: formatColor({ ...c, a: 1 }) }}
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <Track value={c.h} max={360} onChange={(h) => setColor({ ...c, h: Math.min(359.999, h) })} onEnd={done} background={HUES} label={locale.hue} valueText={`${Math.round(c.h)}°`} slot={slot} />
          {!disabledAlpha && (
            <Track
              value={c.a * 100}
              max={100}
              onChange={(a) => setColor({ ...c, a: Math.round(a) / 100 })}
              onEnd={done}
              checker
              background={`linear-gradient(to right, transparent, ${formatColor({ ...c, a: 1 })})`}
              label={locale.alpha}
              valueText={`${Math.round(c.a * 100)}%`}
              slot={slot}
            />
          )}
        </div>
        <Swatch color={color} {...slot('preview', 'size-8 rounded-md')} />
      </div>

      <div {...slot('format', 'flex items-center gap-1.5')}>
        <Radio.Group
          optionType="button"
          size="small"
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          options={[
            { label: locale.hex, value: 'hex' },
            { label: locale.rgb, value: 'rgb' },
            { label: locale.hsb, value: 'hsb' },
          ]}
        />
      </div>
      <div {...slot('inputs', 'flex items-center gap-1.5')}>
        {format === 'hex' && (
          <Input
            size="small"
            prefix="#"
            value={hexText}
            aria-label={locale.hex}
            className="min-w-0 flex-1"
            onChange={(e) => {
              const t = e.target.value.replace(/[^\da-f]/gi, '').slice(0, 8);
              setHexText(t);
              const parsed = [3, 4, 6, 8].includes(t.length) ? parseColor(`#${t}`) : null;
              if (parsed) setColor(disabledAlpha ? { ...parsed, a: 1 } : parsed);
            }}
            onBlur={() => {
              setHexText(color ? formatColor(color, 'hex').slice(1) : '');
              done();
            }}
          />
        )}
        {format === 'rgb' && (
          <>
            {num(rgb.r, 255, (v) => setRgb('r', v), 'R')}
            {num(rgb.g, 255, (v) => setRgb('g', v), 'G')}
            {num(rgb.b, 255, (v) => setRgb('b', v), 'B')}
          </>
        )}
        {format === 'hsb' && (
          <>
            {num(c.h, 359, (v) => setColor(withChannel(c, 'h', v)), 'H')}
            {num(c.s, 100, (v) => setColor(withChannel(c, 's', v)), 'S')}
            {num(c.v, 100, (v) => setColor(withChannel(c, 'v', v)), 'B')}
          </>
        )}
        {!disabledAlpha && (
          <div className="w-[5.5rem] shrink-0">
            <InputNumber
              size="small"
              controls={false}
              min={0}
              max={100}
              precision={0}
              value={Math.round(c.a * 100)}
              onChange={(v) => v !== null && (setColor({ ...c, a: v / 100 }), done())}
              addonAfter="%"
              aria-label={locale.alpha}
            />
          </div>
        )}
      </div>

      {presets?.map((group, gi) => (
        <div key={typeof group.label === 'string' ? group.label : gi} {...slot('presets', 'flex flex-col gap-1.5 border-t border-line pt-2.5 dark:border-line-dark')}>
          <span {...slot('preset-title', 'text-xs font-medium text-ink/65 dark:text-ink-dark/65')}>{group.label}</span>
          <div className="flex flex-wrap gap-1.5">
            {group.colors.map((col) => {
              const parsed = parseColor(col);
              const active = sameColor(parsed, color);
              return (
                <button
                  key={col}
                  type="button"
                  title={col}
                  aria-label={col}
                  aria-pressed={active}
                  onClick={() => {
                    setColor(parsed);
                    done(parsed);
                  }}
                  {...slot(
                    'preset',
                    cx(
                      'cursor-pointer rounded-md p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-primary',
                      active ? 'ring-2 ring-primary' : 'hover:ring-2 hover:ring-black/15 dark:hover:ring-white/25'
                    )
                  )}
                >
                  <Swatch color={parsed} className="block size-5" />
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {allowClear && (
        <div className="flex justify-end border-t border-line pt-2 dark:border-line-dark">
          <button
            type="button"
            onClick={onClear}
            {...slot('clear', 'cursor-pointer rounded px-2 py-1 text-xs text-ink/65 hover:bg-black/[0.05] hover:text-danger dark:text-ink-dark/65 dark:hover:bg-white/10')}
          >
            {locale.clear}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Color field: a swatch that opens a panel with a saturation / brightness area, hue and opacity
 * tracks, HEX / RGB / HSB inputs and preset colors. E.g. a label color for statuses, or a company's
 * theme color.
 *
 * @param {string|null} value / defaultValue   any readable color ('#0d6efd', 'rgb(...)', 'hsb(...)')
 * @param {(color: string|null, hex: string|null) => void} onChange   color in `format`, plus its hex
 * @param {(color: string|null, hex: string|null) => void} onChangeComplete   once a drag / edit ends
 * @param {'hex'|'rgb'|'hsb'} format / defaultFormat   text format of onChange and the inputs
 * @param {(format) => void} onFormatChange
 * @param {{ label, colors: string[] }[]} presets
 * @param {boolean} allowClear     a Clear button; the value becomes null
 * @param {boolean} disabledAlpha  no opacity
 * @param {boolean|((color) => ReactNode)} showText   text next to the swatch
 * @param {boolean} open / onOpenChange
 * @param {'small'|'middle'|'large'} size
 * @param {(panel: ReactNode) => ReactNode} panelRender   wrap the panel, e.g. to add your own colors or a note
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root (the swatch button), swatch, text, popup,
 *                                       panel, area, track, preview, format, inputs, presets, preset-title, preset,
 *                                       clear (parts carry data-slot="color-picker-<part>"; the popup takes only
 *                                       the class / style)
 * Other props (data-*, ...) reach the swatch button. Defaults for every ColorPicker can come from
 * <ConfigProvider components={{ ColorPicker: {...} }}>.
 */
export default function ColorPicker(props) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    onChangeComplete,
    format: formatProp,
    defaultFormat = 'hex',
    onFormatChange,
    presets,
    allowClear = false,
    disabledAlpha = false,
    showText = false,
    panelRender,
    open,
    onOpenChange,
    placement = 'bottomLeft',
    popupClassName,
    popupStyle,
    size: _size, // resolved below, so a preset size sits under the Form size
    disabled: _disabled,
    status: statusProp,
    id: idProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    ...rest // data-* and other attributes reach the swatch button
  } = useComponentProps('ColorPicker', props);
  const slot = slots('color-picker', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const locale = useComponentLocale('ColorPicker', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('ColorPicker');
  const { size, disabled, status, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, preset });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const [format, setFormatState] = useControlled(formatProp, defaultFormat);
  // keep the exact HSV while dragging: a grey has no hue, so the hue would jump without this
  const [color, setColorState] = useState(() => parseColor(value));
  const latest = useRef(color);

  useEffect(() => {
    const parsed = parseColor(value);
    if (!sameColor(parsed, latest.current)) {
      latest.current = parsed;
      setColorState(parsed);
    }
  }, [value]);

  const out = (c) => (c ? [formatColor(c, format), formatColor(c, 'hex')] : [null, null]);

  const setColor = (c) => {
    const next = c && disabledAlpha ? { ...c, a: 1 } : c;
    latest.current = next;
    setColorState(next);
    const [text, hex] = out(next);
    if (text !== (value ?? null)) {
      setValue(text);
      onChange?.(text, hex);
    }
  };
  const done = (c = latest.current) => onChangeComplete?.(...out(c));
  const setFormat = (f) => {
    setFormatState(f);
    onFormatChange?.(f);
    if (latest.current) {
      const [text, hex] = [formatColor(latest.current, f), formatColor(latest.current, 'hex')];
      setValue(text);
      onChange?.(text, hex);
    }
  };

  const text = typeof showText === 'function' ? showText(color) : showText ? (color ? formatColor(color, format) : locale.empty) : null;
  const s = FIELD_SIZES[size];

  const trigger = children ?? (
    <button
      {...rest}
      type="button"
      id={id}
      disabled={disabled}
      aria-label={ariaLabel ?? (labelId ? undefined : locale.picker)}
      aria-haspopup="dialog"
      {...slot(
        'root',
        cx(
          fieldBox({ status, disabled, rounded: 'rounded-md' }),
          s.h,
          s.text,
          'inline-flex cursor-pointer items-center gap-2 px-1 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none disabled:cursor-not-allowed',
          text !== null && 'pr-2.5'
        )
      )}
    >
      <Swatch color={color} {...slot('swatch', SWATCH[size] ?? SWATCH.middle)} />
      {text !== null && <span {...slot('text', 'font-mono text-[0.92em] whitespace-nowrap')}>{text}</span>}
    </button>
  );

  const panel = (
    <Panel
      color={color}
      setColor={setColor}
      done={done}
      format={format}
      setFormat={setFormat}
      disabledAlpha={disabledAlpha}
      presets={presets}
      allowClear={allowClear}
      onClear={() => {
        setColor(null);
        done(null);
      }}
      locale={locale}
      slot={slot}
    />
  );

  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      arrow={false}
      open={open}
      onOpenChange={onOpenChange}
      disabled={disabled}
      role="dialog"
      zIndex={1050}
      panelClassName={slot.cls('popup', 'rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}
      panelStyle={slot.sty('popup')}
      popup={panelRender ? panelRender(panel) : panel}
    >
      {trigger}
    </FloatingTrigger>
  );
}
