import { useMemo } from 'react';
import { CircleCheck, Loader2, RotateCcw } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { encodeQR, modulesToPath } from '@klaveriuzent/essential-ui-core/QRCode/qrUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleCheck, Loader2, RotateCcw };

const DEFAULT_LOCALE = {
  label: 'QR code',
  expired: 'QR code expired',
  refresh: 'Refresh',
  scanned: 'Scanned',
  loading: 'Loading',
  tooLong: 'Text too long for a QR code',
};

/**
 * QR code drawn as SVG (sharp at any size, prints well).
 *
 * @param {string} value          text or link to encode (UTF-8)
 * @param {number} size           px, default 160
 * @param {'L'|'M'|'Q'|'H'} errorLevel   how much damage it survives (7 / 15 / 25 / 30%); default M,
 *                                raised to H when an icon covers the middle
 * @param {string} color          dark modules (default #000; keep it dark on light for scanners)
 * @param {string} bgColor        background (default #fff)
 * @param {boolean} bordered      white box with a border around it (default true)
 * @param {string} icon           image URL shown in the middle
 * @param {number} iconSize       px, default 40
 * @param {number} margin         quiet zone in modules (default: 1 with a border, 4 without)
 * @param {'active'|'expired'|'loading'|'scanned'} status   overlay over the code
 * @param {() => void} onRefresh  "Refresh" button on an expired code
 * @param {object} classNames / styles   class / style per part: root, code (the svg), icon, status (the overlay),
 *                                refresh (data-slot="qrcode-<part>")
 * Defaults for every QRCode can come from <ConfigProvider components={{ QRCode: {...} }}>.
 */
export default function QRCode(props) {
  const {
  value = '',
  size = 160,
  errorLevel,
  color = '#000000',
  bgColor = '#ffffff',
  bordered = true,
  icon,
  iconSize = 40,
  margin,
  status = 'active',
  onRefresh,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the root element
  } = useComponentProps('QRCode', props);
  const slot = slots('qrcode', { className, style, classNames, styles });
  const { CircleCheck, Loader2, RotateCcw } = useIcons(ICONS);
  const locale = useComponentLocale('QRCode', DEFAULT_LOCALE, localeProp);
  const level = errorLevel ?? (icon ? 'H' : 'M');
  const qr = useMemo(() => {
    try {
      return encodeQR(value, { errorLevel: level });
    } catch {
      return null; // too long for any version
    }
  }, [value, level]);
  const quiet = margin ?? (bordered ? 1 : 4);
  const span = (qr?.size ?? 21) + quiet * 2;
  const iconModules = (iconSize / size) * span;
  const at = (span - iconModules) / 2;

  return (
    <div {...rest} {...slot('root', cx('relative inline-flex shrink-0 overflow-hidden', bordered && 'rounded-lg border border-line p-2 dark:border-line-dark'), { background: bgColor })}>
      {qr ? (
        <svg
          role="img"
          aria-label={ariaLabel ?? `${locale.label}: ${value}`}
          width={size}
          height={size}
          viewBox={`0 0 ${span} ${span}`}
          shapeRendering="crispEdges"
          {...slot('code', 'block')}
        >
          <rect width={span} height={span} fill={bgColor} />
          <path d={modulesToPath(qr.modules, quiet)} fill={color} />
          {icon && (
            <>
              <rect x={at - 0.5} y={at - 0.5} width={iconModules + 1} height={iconModules + 1} rx={1} fill={bgColor} />
              <image href={icon} x={at} y={at} width={iconModules} height={iconModules} preserveAspectRatio="xMidYMid meet" {...slot('icon')} />
            </>
          )}
        </svg>
      ) : (
        <div role="img" aria-label={locale.tooLong} {...slot('code', 'flex items-center justify-center p-3 text-center text-xs text-danger', { width: size, height: size })}>
          {locale.tooLong}
        </div>
      )}

      {status !== 'active' && (
        <div {...slot('status', 'absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/90 text-sm text-ink')} role="status">
          {status === 'loading' && (
            <>
              <Loader2 className="size-6 animate-spin text-primary" />
              <span className="sr-only">{locale.loading}</span>
            </>
          )}
          {status === 'expired' && (
            <>
              <span className="font-medium">{locale.expired}</span>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  {...slot(
                    'refresh',
                    'flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none'
                  )}
                >
                  <RotateCcw className="size-4" />
                  {locale.refresh}
                </button>
              )}
            </>
          )}
          {status === 'scanned' && (
            <>
              <CircleCheck className="size-7 text-success" />
              <span className="font-medium">{locale.scanned}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
