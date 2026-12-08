import { useId } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CircleAlert } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { formatAmount, formatPercent } from '@klaveriuzent/essential-ui-core/BudgetMeter/amount.js';
import { computeBudget, sumBudgets } from '@klaveriuzent/essential-ui-core/BudgetMeter/budgetUtils.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';
import type { BudgetAmounts, BudgetSegment } from '@klaveriuzent/essential-ui-core/BudgetMeter/budgetUtils.js';

export type { BudgetAmounts };

/** Parts of a BudgetMeter (classNames / styles keys; data-slot="budget-meter-<part>"). */
export type BudgetMeterPart =
  | 'root'
  | 'header'
  | 'title'
  | 'description'
  | 'total'
  | 'bar'
  | 'segment'
  | 'over'
  | 'marker'
  | 'alert'
  | 'legend'
  | 'legend-item'
  | 'swatch'
  | 'value';

/** Parts of a BudgetMeter.List (data-slot="budget-meter-list-<part>"). */
export type BudgetMeterListPart = 'root' | 'total' | 'grid' | 'card';

/** A bar segment: spent, committed in POs, this request. */
export type BudgetSegmentKey = BudgetSegment['key'];

/** Own color per bar segment: a theme color ('success', ...) or CSS color. */
export type BudgetMeterColors = Partial<Record<BudgetSegmentKey, string>>;

export interface BudgetMeterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title'>, PartProps<BudgetMeterPart> {
  /** Budget */
  budget?: number | null;
  /** Spent (invoiced / received) */
  actual?: number | null;
  /** Committed in open POs */
  committed?: number | null;
  /** This request (e.g. the PR to approve) */
  request?: number | null;
  /** E.g. the cost center code */
  title?: ReactNode;
  /** E.g. the cost center name */
  description?: ReactNode;
  /** Share of the budget that counts as near the limit. @default 0.9 */
  warnAt?: number;
  /** Money format; default from the ConfigProvider locale */
  formatter?: (value: number) => string;
  /** small: a thin one-line bar for table cells. @default 'default' */
  size?: 'default' | 'small';
  /** Legend with amounts and percentages. @default true */
  showLegend?: boolean;
  /** Your own color per bar segment (spent, committed, this request), in the bar and the legend: a theme color ('success', ...) or CSS color */
  colors?: BudgetMeterColors;
  /** Texts: budget, actual, committed, request, remaining, over, overBy(a), nearLimit, used(p), total */
  locale?: ComponentLocaleProp<'BudgetMeter'>;
}

/** One cost center of a BudgetMeter.List. */
export interface BudgetMeterListItem extends BudgetAmounts {
  /** Unique key */
  key: Key;
  /** E.g. the cost center code */
  title?: ReactNode;
  /** E.g. the cost center name */
  description?: ReactNode;
  /** Segment colors for this card (wins over the list's colors) */
  colors?: BudgetMeterColors;
}

export interface BudgetMeterListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<BudgetMeterListPart> {
  /** Cost centers. @default [] */
  items?: BudgetMeterListItem[];
  /** Cards per row from medium screens up. @default 2 */
  columns?: 1 | 2 | 3 | 4;
  /** A summary of all cost centers on top. @default false */
  showTotal?: boolean;
  /** Same as BudgetMeter */
  warnAt?: number;
  /** Same as BudgetMeter */
  formatter?: (value: number) => string;
  /** Same as BudgetMeter */
  locale?: ComponentLocaleProp<'BudgetMeter'>;
  /** Segment colors for every card (item.colors wins) */
  colors?: BudgetMeterColors;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert };

const DEFAULT_LOCALE: ComponentLocale<'BudgetMeter'> = {
  budget: 'Budget',
  actual: 'Spent',
  committed: 'Committed',
  request: 'This request',
  remaining: 'Remaining',
  over: 'Over budget',
  overBy: (amount) => `Over budget by ${amount}`,
  nearLimit: 'Near the limit',
  used: (pct) => `${pct} used`,
  total: 'Total',
};

// segment looks: solid, lighter, striped; the legend repeats them so color is not the only cue
const SEGMENTS: Record<BudgetSegmentKey, { bar: string; swatch: string; striped?: boolean }> = {
  actual: { bar: 'bg-primary', swatch: 'bg-primary' },
  committed: { bar: 'bg-primary/45', swatch: 'bg-primary/45' },
  request: { bar: 'bg-warning', swatch: 'bg-warning', striped: true },
};
const STRIPES: CSSProperties = { backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0 3px, transparent 3px 7px)' };
const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
/** own segment color (theme name or CSS color) as an inline background, else nothing */
const colorStyle = (c: string | undefined): CSSProperties | null => (c ? { backgroundColor: THEME.includes(c) ? `var(--color-${c})` : c } : null);

/** The amount formatter: the `formatter` prop, else the ConfigProvider number / currency format. */
function useFormatter(formatter: ((value: number) => string) | undefined) {
  const fmt = useFormatLocale();
  return { format: formatter ?? ((v: number) => formatAmount(v, fmt)), numberLocale: fmt.numberLocale };
}

/**
 * A cost center's budget: what is spent, committed in open POs, asked in this request, and what
 * remains, as one stacked bar with a legend. Goes red with a marker at the budget line when the
 * request would pass it.
 *
 * @param {number} budget
 * @param {number} actual       spent (invoiced / received)
 * @param {number} committed    open purchase orders
 * @param {number} request      the request being looked at (e.g. the PR to approve)
 * @param {React.ReactNode} title / description   e.g. the cost center code and name
 * @param {number} warnAt       share of the budget that counts as near the limit (default 0.9)
 * @param {(value) => string} formatter   amount format (default: ConfigProvider locale, else plain number)
 * @param {'default'|'small'} size        small: a thin bar with one line of text, for table cells
 * @param {boolean} showLegend   default true (size default)
 * @param {{ actual?, committed?, request? }} colors   own color per segment (theme name or CSS color), bar and legend
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, title, description, total, bar, segment,
 *        over, marker, alert, legend, legend-item, swatch, value (parts carry data-slot="budget-meter-<part>")
 * Defaults for every BudgetMeter can come from <ConfigProvider components={{ BudgetMeter: {...} }}>.
 */
export default function BudgetMeter(props: BudgetMeterProps) {
  const {
  budget,
  actual,
  committed,
  request,
  title,
  description,
  warnAt = 0.9,
  formatter,
  size = 'default',
  showLegend = true,
  colors,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('BudgetMeter', props);
  const slot = slots('budget-meter', { className, style, classNames, styles });
  const { CircleAlert } = useIcons(ICONS);
  const locale = useComponentLocale('BudgetMeter', DEFAULT_LOCALE, localeProp);
  const { format, numberLocale } = useFormatter(formatter);
  const b = computeBudget({ budget, actual, committed, request }, { warnAt });
  const small = size === 'small';
  const labelId = useId();

  const stateText = b.state === 'over' ? locale.overBy(format(b.over)) : b.state === 'warning' ? locale.nearLimit : null;
  const pct = b.budget > 0 ? formatPercent(b.used / b.budget, numberLocale) : '';
  const summary = `${locale.used(pct)}, ${locale.remaining.toLowerCase()} ${format(Math.max(0, b.remaining))}${stateText ? `, ${stateText}` : ''}`;

  const bar = (
    <div
      role="meter"
      aria-labelledby={title ? labelId : undefined}
      aria-label={title ? undefined : locale.budget}
      aria-valuemin={0}
      aria-valuemax={b.budget}
      aria-valuenow={Math.min(b.used, b.budget)}
      aria-valuetext={summary}
      {...slot('bar', cx('relative w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12', small ? 'h-1.5' : 'h-3'))}
    >
      {b.segments.map((s) =>
        s.width > 0 ? (
          <span
            key={s.key}
            data-segment={s.key}
            {...slot('segment', cx('absolute inset-y-0', !colors?.[s.key] && SEGMENTS[s.key].bar), {
              left: `${s.start}%`,
              width: `${s.width}%`,
              ...(SEGMENTS[s.key].striped ? STRIPES : null),
              ...colorStyle(colors?.[s.key]),
            })}
          />
        ) : null
      )}
      {b.state === 'over' && (
        <>
          {/* the part past the budget, shaded red */}
          <span {...slot('over', 'absolute inset-y-0 right-0 bg-danger/80', { left: `${b.budgetAt}%`, ...STRIPES })} />
          <span {...slot('marker', 'absolute -inset-y-px w-0.5 bg-ink dark:bg-ink-dark', { left: `calc(${b.budgetAt}% - 1px)` })} />
        </>
      )}
    </div>
  );

  if (small) {
    return (
      <div {...rest} {...slot('root', 'grid min-w-32 gap-1')}>
        <div {...slot('header', 'flex items-baseline justify-between gap-2 text-xs')}>
          <span className={cx('tabular-nums', b.state === 'over' ? 'font-medium text-danger dark:text-danger-light' : 'text-ink/70 dark:text-ink-dark/70')}>
            {format(b.used)} / {format(b.budget)}
          </span>
          <span className={cx('tabular-nums', b.state === 'over' ? 'text-danger dark:text-danger-light' : b.state === 'warning' ? 'text-amber-700 dark:text-warning' : 'text-ink/65 dark:text-ink-dark/65')}>
            {pct}
          </span>
        </div>
        {bar}
      </div>
    );
  }

  const legend: [BudgetSegmentKey, number][] = [
    ['actual', b.segments[0].value],
    ['committed', b.segments[1].value],
    ['request', b.segments[2].value],
  ];

  return (
    <div {...rest} {...slot('root', 'grid gap-3')}>
      {(title || description) && (
        <div {...slot('header', 'flex flex-wrap items-start justify-between gap-x-4 gap-y-1')}>
          <div className="min-w-0">
            {title && (
              <div id={labelId} {...slot('title', 'font-medium')}>
                {title}
              </div>
            )}
            {description && <div {...slot('description', 'text-sm text-ink/65 dark:text-ink-dark/65')}>{description}</div>}
          </div>
          <div {...slot('total', 'text-right')}>
            <div className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.budget}</div>
            <div className="font-semibold tabular-nums">{format(b.budget)}</div>
          </div>
        </div>
      )}
      {bar}
      {stateText && (
        <div
          {...slot('alert', cx('flex items-center gap-1.5 text-sm font-medium', b.state === 'over' ? 'text-danger dark:text-danger-light' : 'text-amber-700 dark:text-warning'))}
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {stateText}
        </div>
      )}
      {showLegend && (
        <dl {...slot('legend', 'grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4')}>
          {legend.map(([key, value]) => (
            <div key={key} {...slot('legend-item', 'min-w-0')}>
              <dt className="flex items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
                <span
                  {...slot('swatch', cx('size-2.5 shrink-0 rounded-sm', !colors?.[key] && SEGMENTS[key].swatch), SEGMENTS[key].striped || colors?.[key] ? { ...(SEGMENTS[key].striped ? STRIPES : null), ...colorStyle(colors?.[key]) } : undefined)}
                  aria-hidden="true"
                />
                {locale[key]}
              </dt>
              <dd {...slot('value', 'tabular-nums')}>
                {format(value)}
                {b.budget > 0 && <span className="ml-1 text-xs text-ink/65 dark:text-ink-dark/65">{formatPercent(value / b.budget, numberLocale)}</span>}
              </dd>
            </div>
          ))}
          <div {...slot('legend-item', 'min-w-0')}>
            <dt className="flex items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
              {b.state === 'over' ? (
                <span className="size-2.5 shrink-0 rounded-sm bg-danger/80" style={STRIPES} aria-hidden="true" />
              ) : (
                <span className="size-2.5 shrink-0 rounded-sm bg-black/[0.07] ring-1 ring-black/10 ring-inset dark:bg-white/12 dark:ring-white/15" aria-hidden="true" />
              )}
              {b.state === 'over' ? locale.over : locale.remaining}
            </dt>
            <dd {...slot('value', cx('font-medium tabular-nums', b.state === 'over' && 'text-danger dark:text-danger-light'))}>
              {b.state === 'over' ? `−${format(b.over)}` : format(b.remaining)}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

/**
 * Several cost centers in a grid of cards (or one column), with an optional total on top.
 *
 * @param {{ key, title, description?, budget, actual, committed, request }[]} items
 * @param {number} columns       cards per row from medium screens up (default 2)
 * @param {boolean} showTotal    a summary meter over all items
 * @param {{ actual?, committed?, request? }} colors   own segment colors for every meter
 * @param {object} classNames / styles   class / style per part: root, total, grid, card
 *        (parts carry data-slot="budget-meter-list-<part>")
 * Defaults can come from <ConfigProvider components={{ 'BudgetMeter.List': {...} }}>.
 */
function BudgetMeterList(props: BudgetMeterListProps) {
  const { items = [], columns = 2, showTotal = false, warnAt, formatter, colors, locale: localeProp, className, style, classNames, styles, ...rest } = useComponentProps('BudgetMeter.List', props);
  const slot = slots('budget-meter-list', { className, style, classNames, styles });
  const locale = useComponentLocale('BudgetMeter', DEFAULT_LOCALE, localeProp);
  const cols = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' }[columns] ?? 'md:grid-cols-2';
  const card = 'rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark';
  const cardCls = slot.cls('card', card);
  const cardSty = slot.sty('card');
  return (
    <div {...rest} {...slot('root', 'grid gap-4')}>
      {showTotal && items.length > 1 && (
        <div {...slot('total', card)}>
          <BudgetMeter title={locale.total} {...sumBudgets(items)} warnAt={warnAt} formatter={formatter} colors={colors} locale={localeProp} />
        </div>
      )}
      <div {...slot('grid', cx('grid grid-cols-1 gap-4', cols))}>
        {items.map(({ key, ...it }) => (
          <div key={key ?? it.title} data-slot="budget-meter-list-card" className={cardCls} style={cardSty}>
            <BudgetMeter {...it} warnAt={warnAt} formatter={formatter} colors={it.colors ?? colors} locale={localeProp} />
          </div>
        ))}
      </div>
    </div>
  );
}

BudgetMeter.List = BudgetMeterList;
