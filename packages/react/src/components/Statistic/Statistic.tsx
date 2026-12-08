import { ArrowDownRight, ArrowUpRight, Minus } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Countdown from './Countdown.tsx';
import { useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a Statistic (classNames / styles keys; data-slot="statistic-<part>"). */
export type StatisticPart = 'root' | 'icon' | 'body' | 'title' | 'value' | 'prefix' | 'suffix' | 'trend';

/** Theme colors of the tile icon square. */
export type StatisticThemeColor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

/** Change against an earlier period. */
export interface StatisticTrend {
  /** The change, e.g. 12 or -3.5 */
  value: number;
  /** After the number. @default '%' */
  suffix?: ReactNode;
  /** The comparison, e.g. 'vs last month' */
  label?: ReactNode;
  /** Which direction is good (green): 'down' for numbers that are better when lower. @default 'up' */
  good?: 'up' | 'down';
}

export interface StatisticProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'prefix' | 'color' | 'className' | 'style' | 'children'>, PartProps<StatisticPart> {
  /** Title above the value */
  title?: ReactNode;
  /** Value to display */
  value?: number | string;
  /** Before the value, e.g. "Rp" or an icon */
  prefix?: ReactNode;
  /** After the value, e.g. "%" */
  suffix?: ReactNode;
  /** Decimal places */
  precision?: number;
  /** Thousands separator. @default ',' */
  groupSeparator?: string;
  /** Decimal separator. @default '.' */
  decimalSeparator?: string;
  /** Value style, e.g. color */
  valueStyle?: CSSProperties;
  /** Custom value rendering */
  formatter?: (value: number | string | undefined) => ReactNode;
  /** Show a placeholder. @default false */
  loading?: boolean;
  /** tile (extra): icon in a colored square left of the number, for KPI cards. @default 'default' */
  variant?: 'default' | 'tile';
  /** Icon for the tile variant */
  icon?: ReactNode;
  /** Tile icon square color: a theme color or any CSS color. @default 'primary' */
  color?: StatisticThemeColor | (string & {});
  /** Change against an earlier period (extra): green when it moves the good way, red when not */
  trend?: StatisticTrend;
}

// precision / separators are left out: the countdown text comes from `format` only
export interface StatisticCountdownProps extends Omit<StatisticProps, 'value' | 'formatter' | 'onChange' | 'precision' | 'groupSeparator' | 'decimalSeparator'> {
  /** The deadline */
  value: DateInput;
  /** D (days), H/HH, m/mm, s/ss, SSS and [text]; a missing unit folds into the next smaller one. @default 'HH:mm:ss' */
  format?: string;
  /** Once, at zero */
  onFinish?: () => void;
  /** Every tick, with the ms left */
  onChange?: (remaining: number) => void;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDownRight, ArrowUpRight, Minus };

const THEME: readonly string[] = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c: string): string => (THEME.includes(c) ? `var(--color-${c})` : c);

/** Formats numbers: precision + thousands separator. Non-numeric values are shown as-is. */
function formatValue(
  value: number | string | undefined,
  precision: number | undefined,
  groupSeparator: string,
  decimalSeparator: string,
): { int: number | string | undefined; decimal: string } {
  const num = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (Number.isNaN(num)) return { int: value, decimal: '' };
  // toFixed only accepts 0..100; anything else (negative, NaN) would throw and break the page
  const digits = precision !== undefined && Number.isFinite(precision) ? Math.min(100, Math.max(0, Math.trunc(precision))) : undefined;
  const fixed = digits !== undefined ? num.toFixed(digits) : String(num);
  const [intPart, decimalPart] = fixed.split('.');
  const sign = intPart.startsWith('-') ? '-' : '';
  const grouped = intPart.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, groupSeparator);
  return { int: sign + grouped, decimal: decimalPart ? decimalSeparator + decimalPart : '' };
}

/**
 * Displays a number with a title. Put it inside a Card for a dashboard tile.
 *
 * @param {React.ReactNode} title
 * @param {number|string} value
 * @param {React.ReactNode} prefix   before the value, e.g. "Rp" or an icon
 * @param {React.ReactNode} suffix   after the value, e.g. "%"
 * @param {number} precision         decimal places
 * @param {string} groupSeparator    thousands separator
 * @param {string} decimalSeparator
 * @param {object} valueStyle        style of the value, e.g. { color: 'var(--fg-success)' } (the --fg-* colors
 *                                    switch to lighter shades in dark mode)
 * @param {(value) => React.ReactNode} formatter  fully custom value rendering
 * @param {boolean} loading
 * @param {'default'|'tile'} variant  tile: `icon` in a tinted square on the left,
 *                                    title and value on its right; for dashboard KPI cards
 * @param {React.ReactNode} icon      tile icon, e.g. icon={<ClipboardList />}
 * @param {string} color              tile color: a theme color ('primary', 'success', ...) or any CSS color
 * @param {{value: number, suffix?, label?, good?: 'up'|'down'}} trend  change against an earlier period
 *        (extra): ▲/▼ with the number, green when it moves the good way (good: 'down' for costs, late
 *        deliveries, ...), red otherwise; label is the comparison, e.g. 'vs last month'
 * @param {object} classNames / styles   class / style per part: root, icon, body (tile), title, value, prefix,
 *                                    suffix, trend (data-slot="statistic-<part>")
 * Defaults for every Statistic can come from <ConfigProvider components={{ Statistic: {...} }}>.
 */
function Statistic(props: StatisticProps) {
  const {
  title,
  value,
  prefix,
  suffix,
  precision,
  groupSeparator: groupProp,
  decimalSeparator: decimalProp,
  valueStyle,
  formatter,
  loading = false,
  variant = 'default',
  icon,
  color = 'primary',
  trend,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Statistic', props);
  const slot = slots('statistic', { className, style, classNames, styles });
  const fmt = useFormatLocale();
  const groupSeparator = groupProp ?? fmt.groupSeparator ?? ',';
  const decimalSeparator = decimalProp ?? fmt.decimalSeparator ?? '.';
  const { int, decimal } = formatValue(value, precision, groupSeparator, decimalSeparator);
  const body = (
    <>
      {/* small caps title: the library's label look (same as Descriptions and the clean Table header) */}
      {title && <div {...slot('title', 'mb-1.5 text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65')}>{title}</div>}
      {loading ? (
        <div className="h-8 w-32 animate-pulse rounded bg-skeleton dark:bg-skeleton-dark" aria-busy="true" />
      ) : (
        <div {...slot('value', 'flex flex-wrap items-center text-2xl leading-8 font-semibold break-words tabular-nums', valueStyle)}>
          {prefix && <span {...slot('prefix', 'mr-1 inline-flex items-center [&_svg]:size-5')}>{prefix}</span>}
          {formatter ? (
            formatter(value)
          ) : (
            <span>
              {int}
              {decimal && <span className="text-base">{decimal}</span>}
            </span>
          )}
          {suffix && <span {...slot('suffix', 'ml-1 inline-flex items-center text-base [&_svg]:size-5')}>{suffix}</span>}
        </div>
      )}
      {trend && !loading && <Trend {...trend} slotProps={slot('trend', 'mt-1 flex flex-wrap items-center gap-x-1.5 text-xs')} />}
    </>
  );

  if (variant === 'tile') {
    const c = colorVar(color);
    // the icon is text-like: a theme color uses its readable shade (lighter in dark mode); the tint keeps the base
    const fg = THEME.includes(color) ? `var(--fg-${color})` : c;
    return (
      <div {...rest} {...slot('root', 'flex items-center gap-4')}>
        {icon && (
          <span
            aria-hidden="true"
            {...slot('icon', 'flex size-12 shrink-0 items-center justify-center rounded-lg [:where(&)_svg]:size-6', {
              color: fg,
              background: `color-mix(in srgb, ${c} 14%, transparent)`,
            })}
          >
            {icon}
          </span>
        )}
        <div {...slot('body', 'min-w-0 flex-1')}>{body}</div>
      </div>
    );
  }
  return (
    <div {...rest} {...slot('root')}>
      {body}
    </div>
  );
}

/** ▲ 12% vs last month: green when the change goes the good way, red when not, grey when flat. */
function Trend({ value, suffix = '%', label, good = 'up', slotProps }: StatisticTrend & { slotProps: SlotProps }) {
  const { ArrowDownRight, ArrowUpRight, Minus } = useIcons(ICONS);
  const n = Number(value) || 0;
  const tone = n === 0 ? 'text-ink/65 dark:text-ink-dark/65' : (n > 0) === (good === 'up') ? 'text-success dark:text-success-light' : 'text-danger dark:text-danger-light';
  const Icon = n > 0 ? ArrowUpRight : n < 0 ? ArrowDownRight : Minus;
  return (
    <div {...slotProps}>
      <span className={cx('inline-flex items-center gap-0.5 font-medium tabular-nums', tone)}>
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        {n > 0 ? '+' : ''}
        {n}
        {suffix}
      </span>
      {label && <span className="text-ink/65 dark:text-ink-dark/65">{label}</span>}
    </div>
  );
}

/** Statistic.Countdown: counts down to a deadline (see Countdown.jsx). */
Statistic.Countdown = function StatisticCountdown(props: StatisticCountdownProps) {
  return <Countdown Statistic={Statistic} {...useComponentProps('Statistic.Countdown', props)} />;
};

export default Statistic;
