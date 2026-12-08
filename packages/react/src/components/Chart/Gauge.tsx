import { useMemo } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { ChartFrame, ChartPart } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { GAUGE_END, GAUGE_START, bandOf, formatLocaleNumber, gaugeAngle, gaugeBands } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { statusColor } from '@klaveriuzent/essential-ui-core/Chart/chartRamps.js';
import { arcPath } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartPartName } from './ChartFrame.tsx';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { GaugeRange } from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import type { ReactNode } from 'react';

export type { GaugeRange };

/** Parts of a Gauge (classNames / styles keys; data-slot="chart-<part>"). */
export type GaugePart = Exclude<ChartPartName, 'axis' | 'tooltip'>;

export interface GaugeProps extends Omit<ChartCommonProps<GaugePart>, 'color' | 'legend' | 'meta' | 'title'> {
  /** Value */
  value?: number;
  /** Range start. @default 0 */
  min?: number;
  /** Range end. @default 100 */
  max?: number;
  /** Bands up to each `to`; color: 'success' | 'warning' | 'danger' | 'info' | 'primary' or a CSS color; the label shows under the value */
  ranges?: GaugeRange[];
  /** Marker on the arc, e.g. a target */
  target?: number;
  /** Center value text */
  formatter?: (value: number) => ReactNode;
  /** Text under the value */
  title?: ReactNode;
  /** default 220px, small 140px. @default 'default' */
  size?: 'default' | 'small';
  /** Height, overrides size */
  height?: number;
  /** Value arc color without ranges. @default 'var(--color-primary)' */
  color?: string;
  /** Texts: target */
  locale?: ComponentLocaleProp<'Gauge'>;
}

const DEFAULT_LOCALE = { target: 'Target' };

/**
 * Gauge: one value against its range, e.g. the share of a budget already used. Optional colored
 * bands (e.g. safe / watch / over) give the value a state, shown as a colored dot plus its label.
 *
 * @param {number} value
 * @param {number} min                default 0
 * @param {number} max                default 100
 * @param {{to, color?, label?}[]} ranges   bands up to each `to`; color: 'success' | 'warning' | 'danger' |
 *                                    'info' | 'primary' or any CSS color
 * @param {number} target             marker on the arc (e.g. the planned level)
 * @param {(value) => ReactNode} formatter   center text (default: the number)
 * @param {ReactNode} title           text under the value
 * @param {'default'|'small'} size    default 220px tall, small 140px
 * @param {number} height             overrides the size's height
 * @param {string} color              value arc color when there are no bands (default primary)
 */
export default function Gauge(props: GaugeProps) {
  const {
  value,
  min = 0,
  max = 100,
  ranges,
  target,
  formatter,
  title,
  size = 'default',
  height: heightProp,
  color,
  loading = false,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel = 'Gauge',
  ...rest // id, data-* reach the root element
  } = useComponentProps('Gauge', props);
  const locale = useComponentLocale('Gauge', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const small = size === 'small';
  const height = heightProp ?? (small ? 140 : 220);
  const bands = useMemo(() => gaugeBands(ranges, min, max), [ranges, min, max]);
  const band = bandOf(bands, value);
  const valueColor = band?.color ? statusColor(band.color) : (color ?? 'var(--color-primary)');
  const text = (v: number): ReactNode => (formatter ? formatter(v) : formatLocaleNumber(v, numberLocale));
  const has = value != null && Number.isFinite(value);
  const valueText = has ? text(value!) : '–';

  const draw = (width: number) => {
    const pad = 6;
    const labelSpace = small ? 18 : 24; // min / max labels under the arc ends
    const r = Math.max(10, Math.min(width / 2 - pad, (height - pad - labelSpace) / 1.5));
    const used = pad + r * 1.5 + labelSpace;
    const cxp = width / 2;
    const cyp = Math.max(0, (height - used) / 2) + pad + r; // centered when the width limits the size
    const bandW = small ? 3 : 4;
    const t = Math.max(small ? 8 : 10, r * 0.13);
    const r1 = r - (bands.length ? bandW + 3 : 0);
    const r0 = r1 - t;
    const a = has ? gaugeAngle(value!, min, max) : GAUGE_START;
    const endY = cyp + r * Math.cos(Math.PI / 3);
    const tick = (ang: number, inner: number, outer: number) => [cxp + inner * Math.sin(ang), cyp - inner * Math.cos(ang), cxp + outer * Math.sin(ang), cyp - outer * Math.cos(ang)];
    const ta = target != null ? gaugeAngle(target, min, max) : null;

    return (
      <svg width={width} height={height} className="block" aria-hidden="true">
        {bands.map((b, i) => (
          <path
            key={i}
            d={arcPath(cxp, cyp, r, r - bandW, gaugeAngle(b.from, min, max) + (i ? 0.012 : 0), gaugeAngle(b.to, min, max))}
            style={{ fill: (b.color === undefined ? undefined : statusColor(b.color)) ?? 'var(--color-chart-1)' }}
          />
        ))}
        <path d={arcPath(cxp, cyp, r1, r0, GAUGE_START, GAUGE_END)} className="fill-ink/10 dark:fill-ink-dark/15" />
        {has && a > GAUGE_START && <path d={arcPath(cxp, cyp, r1, r0, GAUGE_START, a)} style={{ fill: valueColor }} className="transition-[d] duration-500" />}
        {ta != null &&
          (() => {
            const [x1, y1, x2, y2] = tick(ta, r0 - 3, r1 + 3);
            return <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2.5} strokeLinecap="round" className="stroke-ink dark:stroke-ink-dark" />;
          })()}
        <text x={cxp + (r1 - t / 2) * Math.sin(GAUGE_START)} y={endY + (small ? 14 : 18)} textAnchor="middle" className="fill-ink/50 text-[11px] tabular-nums dark:fill-ink-dark/50">
          {text(min)}
        </text>
        <text x={cxp + (r1 - t / 2) * Math.sin(GAUGE_END)} y={endY + (small ? 14 : 18)} textAnchor="middle" className="fill-ink/50 text-[11px] tabular-nums dark:fill-ink-dark/50">
          {text(max)}
        </text>
        <foreignObject x={cxp - r0} y={cyp - r0 * 0.62} width={r0 * 2} height={r0 * 1.25}>
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className={cx('leading-tight font-semibold tabular-nums', small ? 'text-lg' : 'text-3xl')}>{valueText}</div>
            {title != null && <div className={cx('mt-0.5 leading-tight text-ink/65 dark:text-ink-dark/65', small ? 'text-[11px]' : 'text-sm')}>{title}</div>}
            {band?.label && (
              <div className={cx('mt-1 inline-flex items-center gap-1.5 font-medium', small ? 'text-[11px]' : 'text-xs')}>
                <span aria-hidden="true" className="size-2 rounded-full" style={{ background: valueColor }} />
                {band.label}
              </div>
            )}
          </div>
        </foreignObject>
      </svg>
    );
  };

  const valueText2 = [has ? (typeof valueText === 'string' || typeof valueText === 'number' ? String(valueText) : String(value)) : '', band?.label, target != null ? `${locale.target} ${text(target)}` : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={false}
      legend={
        target != null ? {
          position: 'bottom',
          node: (
            <ChartPart part="legend" className="mt-1 flex justify-center text-xs text-ink/65 dark:text-ink-dark/65">
              <ChartPart as="span" part="legend-item" className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-ink dark:bg-ink-dark" />
                {locale.target} {text(target)}
              </ChartPart>
            </ChartPart>
          ),
        } : null
      }
      frameProps={{
        role: 'meter',
        'aria-label': ariaLabel,
        'aria-valuemin': min,
        'aria-valuemax': max,
        'aria-valuenow': has ? value : undefined,
        'aria-valuetext': valueText2 || undefined,
        className: 'relative',
      }}
    >
      {draw}
    </ChartFrame>
  );
}
