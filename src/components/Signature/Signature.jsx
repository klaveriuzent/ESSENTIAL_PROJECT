import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { RotateCcw, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { RotateCcw, X };

const DEFAULT_LOCALE = { clear: 'Clear', undo: 'Undo', label: 'Signature pad', placeholder: 'Sign here' };

/** Smooth path through the points: straight segments joined by quadratic curves at their midpoints. */
function drawStroke(ctx, points) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) {
    ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1); // a tap leaves a dot
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const mid = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 };
      ctx.quadraticCurveTo(points[i].x, points[i].y, mid.x, mid.y);
    }
    const last = points.at(-1);
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

/**
 * Signature pad: sign with a mouse, finger or pen. The value is a PNG data URL (or null when empty),
 * so it works inside Form.Item and can be sent to the server as is. The pad always looks like white
 * paper with dark ink, also in dark mode, so the saved image reads well when printed.
 *
 * @param {string|null} value / defaultValue   PNG data URL; an existing signature is shown as an image
 * @param {(dataUrl: string|null) => void} onChange   after every stroke, and null after clearing
 * @param {number} height              px, default 160 (the width follows the container)
 * @param {string} penColor            default '#1f2937'
 * @param {number} strokeWidth         default 2.5
 * @param {React.ReactNode} placeholder   text on the empty pad, default 'Sign here'
 * @param {boolean} allowClear         clear button, default true
 * @param {boolean} disabled / readOnly
 * @param {object} locale              { clear, undo, label }
 * @param {object} classNames / styles   class / style per part: root, canvas, line (the dashed signing
 *                                     line), placeholder, toolbar, undo, clear
 * Other props (aria-*, data-*, ...) reach the root. Defaults for every Signature can come from
 * <ConfigProvider components={{ Signature: {...} }}>.
 */
export default function Signature(props) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    height = 160,
    penColor = '#1f2937',
    strokeWidth = 2.5,
    placeholder: placeholderProp,
    allowClear = true,
    disabled: _disabled,
    readOnly = false,
    status: statusProp,
    id: idProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Signature', props);
  const { RotateCcw, X } = useIcons(ICONS);
  const preset = useFieldPreset('Signature');
  const { disabled, status, id } = useFieldProps({ disabled: props.disabled, status: statusProp, id: idProp, preset });
  const slot = slots('signature', { className, style, classNames, styles });
  const [value, setValue] = useControlled(valueProp, defaultValue);
  const text = useComponentLocale('Signature', DEFAULT_LOCALE, localeProp);
  const placeholder = placeholderProp ?? text.placeholder;
  const canvasRef = useRef(null);
  const strokes = useRef([]); // strokes drawn in this session, in CSS pixels
  const drawing = useRef(null);
  const lastEmitted = useRef(undefined);
  const [width, setWidth] = useState(0);
  const [hasInk, setHasInk] = useState(!!value);
  const locked = disabled || readOnly;

  // the canvas follows the container's width; strokes are kept as points so a resize redraws them
  useLayoutEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !width) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = strokeWidth;
    if (strokes.current.length) {
      strokes.current.forEach((s) => drawStroke(ctx, s));
    } else if (value) {
      // a signature from outside (e.g. saved earlier): show the image, scaled to fit
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(width / img.width, height / img.height, 1);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
      };
      img.src = value;
    }
  };

  // redraw on size change, and when a new value arrives from outside (not the one just emitted)
  useEffect(() => {
    if (value !== lastEmitted.current) {
      strokes.current = [];
      setHasInk(!!value);
    }
    redraw();
  }, [width, height, value, penColor, strokeWidth]); // eslint-disable-line react-hooks/exhaustive-deps -- redraw reads the latest props

  const emit = (next) => {
    lastEmitted.current = next;
    setValue(next);
    onChange?.(next);
  };

  const pointAt = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e) => {
    if (locked || e.button > 0) return;
    e.preventDefault();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    // signing over an image from outside starts a fresh signature
    if (!strokes.current.length && value) redrawEmpty();
    drawing.current = [pointAt(e)];
    strokes.current.push(drawing.current);
    setHasInk(true);
    redraw();
  };
  const move = (e) => {
    if (!drawing.current) return;
    drawing.current.push(pointAt(e));
    redraw();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = null;
    emit(canvasRef.current.toDataURL('image/png'));
  };
  const redrawEmpty = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, width, height);
  };

  const clear = () => {
    strokes.current = [];
    setHasInk(false);
    emit(null);
    redraw();
  };
  const undo = () => {
    strokes.current = strokes.current.slice(0, -1);
    if (!strokes.current.length) return clear();
    redraw();
    emit(canvasRef.current.toDataURL('image/png'));
  };

  const empty = !hasInk;
  return (
    <div
      {...rest}
      {...slot(
        'root',
        cx(
          'group/field relative w-full overflow-hidden rounded-md border bg-white transition-colors',
          status === 'error' ? 'border-danger' : status === 'warning' ? 'border-warning' : 'border-line dark:border-line-dark',
          locked ? 'cursor-not-allowed' : 'cursor-crosshair',
          disabled && 'opacity-60'
        ),
        { height }
      )}
    >
      <canvas
        ref={canvasRef}
        id={id}
        role="img"
        aria-label={empty ? `${text.label}: ${typeof placeholder === 'string' ? placeholder : ''}` : text.label}
        aria-invalid={status === 'error' || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        {...slot('canvas', 'block touch-none select-none', { width: '100%', height })}
      />
      {/* signing line and placeholder, like on paper */}
      <span aria-hidden="true" {...slot('line', 'pointer-events-none absolute inset-x-6 bottom-9 border-b border-dashed border-gray-300')} />
      {empty && (
        <span aria-hidden="true" {...slot('placeholder', 'pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-gray-400')}>
          {placeholder}
        </span>
      )}
      {!locked && !empty && (
        <span {...slot('toolbar', 'absolute top-2 right-2 flex gap-1')}>
          <button
            type="button"
            onClick={undo}
            aria-label={text.undo}
            title={text.undo}
            {...slot('undo', 'flex size-7 cursor-pointer items-center justify-center rounded-md bg-white/90 text-gray-500 shadow-xs ring-1 ring-black/10 hover:text-gray-900 [&_svg]:size-3.5')}
          >
            <RotateCcw />
          </button>
          {allowClear && (
            <button
              type="button"
              onClick={clear}
              aria-label={text.clear}
              title={text.clear}
              {...slot('clear', 'flex size-7 cursor-pointer items-center justify-center rounded-md bg-white/90 text-gray-500 shadow-xs ring-1 ring-black/10 hover:text-danger [&_svg]:size-3.5')}
            >
              <X />
            </button>
          )}
        </span>
      )}
    </div>
  );
}
