import { useId } from 'react';
import { cx } from '../../lib/cx.js';
import { CircleAlert } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import { formatAmount, formatPercent } from './amount.js';
import { computeBudget, sumBudgets } from './budgetUtils.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert };

const DEFAULT_LOCALE = {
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
const SEGMENTS = {
  actual: { bar: 'bg-primary', swatch: 'bg-primary' },
  committed: { bar: 'bg-primary/45', swatch: 'bg-primary/45' },
  request: { bar: 'bg-warning', swatch: 'bg-warning', striped: true },
};
const STRIPES = { backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.45) 0 3px, transparent 3px 7px)' };

/** The amount formatter: the `formatter` prop, else the ConfigProvider number / currency format. */
function useFormatter(formatter) {
  const fmt = useFormatLocale();
  return { format: formatter ?? ((v) => formatAmount(v, fmt)), numberLocale: fmt.numberLocale };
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
 * @param {object} locale
 */
export default function BudgetMeter({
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
  locale: localeProp,
  className,
  style,
}) {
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
      className={cx('relative w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12', small ? 'h-1.5' : 'h-3')}
    >
      {b.segments.map((s) =>
        s.width > 0 ? (
          <span
            key={s.key}
            className={cx('absolute inset-y-0', SEGMENTS[s.key].bar)}
            style={{ left: `${s.start}%`, width: `${s.width}%`, ...(SEGMENTS[s.key].striped ? STRIPES : null) }}
          />
        ) : null
      )}
      {b.state === 'over' && (
        <>
          {/* the part past the budget, shaded red */}
          <span className="absolute inset-y-0 right-0 bg-danger/80" style={{ left: `${b.budgetAt}%`, ...STRIPES }} />
          <span className="absolute -inset-y-px w-0.5 bg-ink dark:bg-ink-dark" style={{ left: `calc(${b.budgetAt}% - 1px)` }} />
        </>
      )}
    </div>
  );

  if (small) {
    return (
      <div className={cx('grid min-w-32 gap-1', className)} style={style}>
        <div className="flex items-baseline justify-between gap-2 text-xs">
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

  const legend = [
    ['actual', b.segments[0].value],
    ['committed', b.segments[1].value],
    ['request', b.segments[2].value],
  ];

  return (
    <div className={cx('grid gap-3', className)} style={style}>
      {(title || description) && (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            {title && (
              <div id={labelId} className="font-medium">
                {title}
              </div>
            )}
            {description && <div className="text-sm text-ink/65 dark:text-ink-dark/65">{description}</div>}
          </div>
          <div className="text-right">
            <div className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.budget}</div>
            <div className="font-semibold tabular-nums">{format(b.budget)}</div>
          </div>
        </div>
      )}
      {bar}
      {stateText && (
        <div
          className={cx(
            'flex items-center gap-1.5 text-sm font-medium',
            b.state === 'over' ? 'text-danger dark:text-danger-light' : 'text-amber-700 dark:text-warning'
          )}
        >
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
          {stateText}
        </div>
      )}
      {showLegend && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          {legend.map(([key, value]) => (
            <div key={key} className="min-w-0">
              <dt className="flex items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
                <span className={cx('size-2.5 shrink-0 rounded-sm', SEGMENTS[key].swatch)} style={SEGMENTS[key].striped ? STRIPES : undefined} aria-hidden="true" />
                {locale[key]}
              </dt>
              <dd className="tabular-nums">
                {format(value)}
                {b.budget > 0 && <span className="ml-1 text-xs text-ink/65 dark:text-ink-dark/65">{formatPercent(value / b.budget, numberLocale)}</span>}
              </dd>
            </div>
          ))}
          <div className="min-w-0">
            <dt className="flex items-center gap-1.5 text-xs text-ink/65 dark:text-ink-dark/65">
              {b.state === 'over' ? (
                <span className="size-2.5 shrink-0 rounded-sm bg-danger/80" style={STRIPES} aria-hidden="true" />
              ) : (
                <span className="size-2.5 shrink-0 rounded-sm bg-black/[0.07] ring-1 ring-black/10 ring-inset dark:bg-white/12 dark:ring-white/15" aria-hidden="true" />
              )}
              {b.state === 'over' ? locale.over : locale.remaining}
            </dt>
            <dd className={cx('font-medium tabular-nums', b.state === 'over' && 'text-danger dark:text-danger-light')}>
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
 */
function BudgetMeterList({ items = [], columns = 2, showTotal = false, warnAt, formatter, locale: localeProp, className, style }) {
  const locale = useComponentLocale('BudgetMeter', DEFAULT_LOCALE, localeProp);
  const cols = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' }[columns] ?? 'md:grid-cols-2';
  const card = 'rounded-lg border border-line bg-surface p-4 dark:border-line-dark dark:bg-surface-dark';
  return (
    <div className={cx('grid gap-4', className)} style={style}>
      {showTotal && items.length > 1 && (
        <div className={card}>
          <BudgetMeter title={locale.total} {...sumBudgets(items)} warnAt={warnAt} formatter={formatter} locale={localeProp} />
        </div>
      )}
      <div className={cx('grid grid-cols-1 gap-4', cols)}>
        {items.map(({ key, ...it }) => (
          <div key={key ?? it.title} className={card}>
            <BudgetMeter {...it} warnAt={warnAt} formatter={formatter} locale={localeProp} />
          </div>
        ))}
      </div>
    </div>
  );
}

BudgetMeter.List = BudgetMeterList;
