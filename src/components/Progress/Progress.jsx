import { useId } from 'react';
import { Check, CircleCheck, CircleX, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '../../lib/cx.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleCheck, CircleX, X };

const STATUS_COLOR = {
  normal: 'var(--color-primary)',
  active: 'var(--color-primary)',
  success: 'var(--color-success)',
  exception: 'var(--color-danger)',
};
const TRAIL = 'color-mix(in srgb, currentColor 10%, transparent)';

const clamp = (n) => Math.max(0, Math.min(100, Number(n) || 0));

/** strokeColor may be a color, or a gradient { from, to } / { '0%': c, '100%': c }. */
function gradientStops(strokeColor) {
  if (!strokeColor || typeof strokeColor === 'string') return null;
  if (strokeColor.from) return [[0, strokeColor.from], [100, strokeColor.to]];
  return Object.entries(strokeColor)
    .map(([k, v]) => [parseFloat(k), v])
    .sort((a, b) => a[0] - b[0]);
}

/**
 * Progress bar or circle.
 *
 * @param {number} percent
 * @param {'line'|'circle'|'dashboard'} type
 * @param {'normal'|'active'|'success'|'exception'} status   100% becomes success automatically
 * @param {boolean} showInfo                 percentage / status icon
 * @param {(percent, successPercent) => ReactNode} format
 * @param {string|{from,to}|object} strokeColor   color or gradient
 * @param {string} trailColor
 * @param {'round'|'square'|'butt'} strokeLinecap
 * @param {'default'|'small'|number|[width, height]} size   line: height or [width, height]; circle: diameter
 * @param {number} steps                     line made of separate blocks
 * @param {{percent, strokeColor?}} success  a second, green segment (e.g. done vs in progress)
 * @param {number} gapDegree                 dashboard: size of the gap at the bottom
 * @param {{type?: 'inner'|'outer', align?: 'start'|'center'|'end'}} percentPosition   line only:
 *        inner puts the percentage inside the filled part (the bar gets taller); outer + align 'start'
 *        puts it before the bar
 * @param {'bold'|'classic'} variant          bold (default): thicker bar / ring and a bold percentage
 *        colored by status (green when done, red when failed); classic: thinner, with ✓ / ✕ status icons
 */
export default function Progress({
  percent = 0,
  type = 'line',
  status: statusProp,
  showInfo = true,
  format,
  strokeColor,
  trailColor,
  strokeLinecap = 'round',
  size = 'default',
  steps,
  success,
  gapDegree = 75,
  percentPosition,
  variant = 'bold',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
}) {
  const { Check, CircleCheck, CircleX, X } = useIcons(ICONS);
  const classic = variant === 'classic';
  const gradientId = useId();
  const value = clamp(percent);
  const successPercent = success ? clamp(success.percent) : 0;
  const status = statusProp ?? (value >= 100 ? 'success' : 'normal');
  const solid = typeof strokeColor === 'string' ? strokeColor : STATUS_COLOR[status];
  const stops = gradientStops(strokeColor);
  const successColor = success?.strokeColor ?? 'var(--color-success)';
  const round = strokeLinecap === 'round';
  // status icons: 16px next to a line, about a third of the diameter inside a circle
  const iconPx = type === 'line' ? 16 : (typeof size === 'number' ? size : Array.isArray(size) ? size[0] : size === 'small' ? 80 : 120) * 0.3;
  const iconStyle = { width: iconPx, height: iconPx };

  const tone = status === 'success' ? 'text-success dark:text-success-light' : status === 'exception' ? 'text-danger dark:text-danger-light' : 'text-ink dark:text-ink-dark';
  const info =
    showInfo &&
    (format ? (
      format(value, successPercent)
    ) : !classic ? (
      // bold look: always the number, colored by status (no status icons)
      <span className={cx('font-semibold tabular-nums', tone)}>
        {Math.round(value)}
        <span className="text-[0.75em] font-medium">%</span>
      </span>
    ) : status === 'exception' ? (
      type === 'line' ? <CircleX style={iconStyle} className="text-danger dark:text-danger-light" /> : <X style={iconStyle} className="text-danger dark:text-danger-light" />
    ) : status === 'success' ? (
      type === 'line' ? <CircleCheck style={iconStyle} className="text-success dark:text-success-light" /> : <Check style={iconStyle} className="text-success dark:text-success-light" />
    ) : (
      `${Math.round(value)}%`
    ));

  // ---- line --------------------------------------------------------------
  if (type === 'line') {
    const inner = percentPosition?.type === 'inner' && !steps && showInfo;
    const align = percentPosition?.align ?? 'end';
    const baseHeight = typeof size === 'number' ? size : Array.isArray(size) ? size[1] : size === 'small' ? 6 : classic ? 8 : 10;
    // inner text needs room: at least 14px (small) / 18px tall
    const height = inner ? Math.max(baseHeight, size === 'small' ? 14 : 18) : baseHeight;
    // too little fill for the text: show it just after the fill instead
    const roomInside = value >= (size === 'small' ? 14 : 10);
    const width = Array.isArray(size) ? size[0] : undefined;
    const fill = stops ? `linear-gradient(to right, ${stops.map(([p, c]) => `${c} ${p}%`).join(', ')})` : solid;

    return (
      <div
        role="progressbar"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cx('flex items-center gap-2', size === 'small' ? 'text-xs' : 'text-sm', className)}
        style={width ? { width } : undefined}
      >
        {steps ? (
          <div className="flex min-w-8 flex-1 gap-0.5">
            {Array.from({ length: steps }, (_, i) => (
              <span
                key={i}
                className="flex-1"
                style={{
                  height,
                  background: (i + 1) / steps <= value / 100 + 1e-9 ? (Array.isArray(strokeColor) ? strokeColor[i] : solid) : trailColor ?? TRAIL,
                }}
              />
            ))}
          </div>
        ) : (
          <div className={cx('relative min-w-8 flex-1 overflow-hidden', round && 'rounded-full')} style={{ height, background: trailColor ?? TRAIL }}>
            <div
              className={cx(
                'h-full transition-[width] duration-300',
                round && 'rounded-full',
                status === 'active' && 'progress-active',
                inner && 'flex items-center',
                inner && { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[align]
              )}
              style={{ width: `${value}%`, background: fill }}
            >
              {inner && roomInside && (
                // on the fill the colored status icons would vanish (green on green), so the inner label
                // uses plain white icons / the number
                <span className="flex items-center px-1.5 text-[11px] leading-none font-medium whitespace-nowrap text-white tabular-nums">
                  {format
                    ? info
                    : !classic
                      ? `${Math.round(value)}%`
                      : status === 'success'
                        ? <Check className="size-3" strokeWidth={3} />
                        : status === 'exception'
                          ? <X className="size-3" strokeWidth={3} />
                          : info}
                </span>
              )}
            </div>
            {inner && !roomInside && (
              <span
                className="absolute inset-y-0 flex items-center pl-1.5 text-[11px] leading-none font-medium text-ink/70 tabular-nums dark:text-ink-dark/70"
                style={{ left: `${value}%` }}
              >
                {info}
              </span>
            )}
            {success && (
              <div className={cx('absolute inset-y-0 left-0 transition-[width] duration-300', round && 'rounded-full')} style={{ width: `${successPercent}%`, background: successColor }} />
            )}
          </div>
        )}
        {/* In a narrow place (e.g. a slim table column) the bar keeps at least 32px and the text gives
            way: it shrinks first and is clipped, instead of the bar disappearing. */}
        {info && !inner && (
          <span
            className={cx(
              'flex min-w-0 shrink-[999] items-center overflow-hidden whitespace-nowrap',
              classic && 'text-ink/70 dark:text-ink-dark/70',
              align === 'start' && percentPosition?.type !== 'inner' && percentPosition && '-order-1'
            )}
          >
            <span className="inline-flex min-w-9 items-center">{info}</span>
          </span>
        )}
      </div>
    );
  }

  // ---- circle / dashboard ------------------------------------------------
  const diameter = typeof size === 'number' ? size : Array.isArray(size) ? size[0] : size === 'small' ? 80 : 120;
  const strokeWidth = classic ? Math.max(4, Math.round(diameter * 0.06)) : Math.max(6, Math.round(diameter * 0.09));
  const r = 50 - (strokeWidth / diameter) * 50;
  const circumference = 2 * Math.PI * r;
  const dashboard = type === 'dashboard';
  const gap = dashboard ? (gapDegree / 360) * circumference : 0;
  const track = circumference - gap;
  // rotate so the gap sits at the bottom (dashboard) or the start is at the top (circle)
  const rotate = dashboard ? 90 + gapDegree / 2 : -90;
  const arc = (pct, color, key) => (
    <circle
      key={key}
      cx="50"
      cy="50"
      r={r}
      fill="none"
      stroke={color}
      strokeWidth={(strokeWidth / diameter) * 100}
      strokeLinecap={pct > 0 ? strokeLinecap : 'butt'}
      strokeDasharray={`${(track * pct) / 100} ${circumference}`}
      className="transition-[stroke-dasharray] duration-300"
      opacity={pct > 0 ? 1 : 0}
    />
  );

  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cx('relative inline-flex items-center justify-center', className)}
      style={{ width: diameter, height: diameter }}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" style={{ transform: `rotate(${rotate}deg)` }}>
        {stops && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              {stops.map(([p, c]) => (
                <stop key={p} offset={`${p}%`} stopColor={c} />
              ))}
            </linearGradient>
          </defs>
        )}
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={trailColor ?? 'currentColor'}
          strokeOpacity={trailColor ? 1 : 0.1}
          strokeWidth={(strokeWidth / diameter) * 100}
          strokeLinecap={dashboard ? strokeLinecap : 'butt'}
          strokeDasharray={`${track} ${circumference}`}
        />
        {arc(value, stops ? `url(#${gradientId})` : solid, 'main')}
        {success && arc(successPercent, successColor, 'success')}
      </svg>
      {info && (
        <span className="relative flex items-center justify-center text-center text-ink dark:text-ink-dark" style={{ fontSize: Math.max(12, diameter * 0.16) }}>
          {info}
        </span>
      )}
    </div>
  );
}
