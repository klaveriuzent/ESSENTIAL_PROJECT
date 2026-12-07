import { useMemo } from 'react';
import { bars } from '@klaveriuzent/essential-ui-core/Barcode/barcodeUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

const DEFAULT_LOCALE = {
  label: 'Barcode',
  invalid: 'Only printable ASCII characters can be encoded',
};

/**
 * Code 128 barcode drawn as SVG, e.g. on a goods receipt or material label. Digit runs are packed
 * two per symbol automatically, so numbers stay short.
 *
 * @param {string} value       printable ASCII text (letters, digits, - / . and spaces)
 * @param {number} height      bar height in px (default 60)
 * @param {number} barWidth    width of the narrowest bar in px (default 2)
 * @param {number} margin      quiet zone on each side, in narrow-bar widths (default 10)
 * @param {string} color       bars and text (default #000)
 * @param {string} bgColor     background (default #fff; scanners need light behind the bars)
 * @param {boolean} showText   the value as text under the bars (default true)
 * @param {number} fontSize    px, default 14
 * @param {object} classNames / styles   class / style per part: root, bars (the group of bars), text, error
 *                             (data-slot="barcode-<part>")
 * Defaults for every Barcode can come from <ConfigProvider components={{ Barcode: {...} }}>.
 */
export default function Barcode(props) {
  const {
  value = '',
  height = 60,
  barWidth = 2,
  margin = 10,
  color = '#000000',
  bgColor = '#ffffff',
  showText = true,
  fontSize = 14,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the root element
  } = useComponentProps('Barcode', props);
  const slot = slots('barcode', { className, style, classNames, styles });
  const locale = useComponentLocale('Barcode', DEFAULT_LOCALE, localeProp);
  const drawn = useMemo(() => {
    try {
      return bars(value, margin);
    } catch {
      return null;
    }
  }, [value, margin]);

  if (!drawn) {
    return (
      <div role="img" aria-label={locale.invalid} {...rest} {...slot('root', 'inline-flex items-center rounded border border-danger/40 px-3 py-2 text-xs text-danger')}>
        <span {...slot('error')}>{locale.invalid}</span>
      </div>
    );
  }

  const textH = showText ? Math.round(fontSize * 1.5) : 0;
  const pad = 6;
  const w = drawn.width * barWidth;
  const h = height + textH + pad * 2;

  return (
    <svg
      role="img"
      aria-label={ariaLabel ?? `${locale.label}: ${value}`}
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      {...rest}
      {...slot('root', 'block max-w-full', { height: 'auto' })}
    >
      <rect width={w} height={h} fill={bgColor} />
      <g fill={color} shapeRendering="crispEdges" {...slot('bars')}>
        {drawn.bars.map(([x, bw]) => (
          <rect key={x} x={x * barWidth} y={pad} width={bw * barWidth} height={height} />
        ))}
      </g>
      {showText && (
        <text x={w / 2} y={pad + height + fontSize * 1.15} textAnchor="middle" fontSize={fontSize} fill={color} fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" letterSpacing="0.08em" {...slot('text')}>
          {value}
        </text>
      )}
    </svg>
  );
}
