import { useMemo } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';
import { Check, CircleAlert, CircleCheck, CircleX, Clock } from '../../lib/icons.jsx';
import Button from '../Button/Button.jsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import { useIcons } from '../ConfigProvider/icons.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleAlert, CircleCheck, CircleX, Clock };
import { formatAmount } from '@klaveriuzent/essential-ui-core/BudgetMeter/amount.js';
import { matchDocument, matchOverview } from '@klaveriuzent/essential-ui-core/ThreeWayMatch/matchUtils.js';

const DEFAULT_LOCALE = {
  item: 'Item',
  po: 'Purchase order',
  gr: 'Goods receipt',
  invoice: 'Invoice',
  qty: 'Qty',
  price: 'Price',
  amount: 'Amount',
  variance: 'Variance',
  status: 'Status',
  ordered: 'Ordered',
  received: 'Received',
  billed: 'Billed',
  total: 'Total',
  partial: 'Partly received',
  accept: 'Accept variance',
  statuses: {
    match: 'Match',
    tolerance: 'Within tolerance',
    mismatch: 'Mismatch',
    'missing-gr': 'No goods receipt',
    'missing-invoice': 'No invoice yet',
    accepted: 'Variance accepted',
  },
  summary: (counts, total) => `${counts.match + counts.accepted} of ${total} lines clear`,
  toleranceNote: (t) => `Tolerance: qty ${t.qtyPercent ?? 0}%, price ${t.pricePercent ?? 0}%`,
};

// tone + icon (built-in name) per status, so the status never relies on color alone
const STATUS = {
  match: { tone: 'text-success-strong dark:text-success-light bg-success/10', icon: 'CircleCheck' },
  accepted: { tone: 'text-success-strong dark:text-success-light bg-success/10', icon: 'Check' },
  tolerance: { tone: 'text-amber-800 dark:text-warning bg-warning/15', icon: 'CircleAlert' },
  mismatch: { tone: 'text-danger-strong dark:text-danger-light bg-danger/10', icon: 'CircleX' },
  'missing-gr': { tone: 'text-ink/70 dark:text-ink-dark/70 bg-black/[0.05] dark:bg-white/10', icon: 'Clock' },
  'missing-invoice': { tone: 'text-ink/70 dark:text-ink-dark/70 bg-black/[0.05] dark:bg-white/10', icon: 'Clock' },
};

// cell highlight for a checked value
const MARK = {
  tolerance: 'bg-warning/15 font-medium text-amber-800 dark:text-warning',
  mismatch: 'bg-danger/10 font-medium text-danger-strong dark:text-danger-light',
};

function StatusTag({ status, label, className, children, ...rest }) {
  const icons = useIcons(ICONS);
  const s = STATUS[status] ?? STATUS.match;
  const Icon = icons[s.icon];
  return (
    <span className={tw(cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap', s.tone), className)} {...rest}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {label}
      {children}
    </span>
  );
}

const th = 'px-3 py-2 text-left font-medium whitespace-nowrap';
const num = 'px-3 py-2 text-right tabular-nums whitespace-nowrap';
const dash = <span className="text-ink/65 dark:text-ink-dark/65">—</span>;

/**
 * Checks a purchase order against its goods receipt and invoice, line by line: quantities received
 * and billed, invoice price against PO price, with tolerances. Differences are marked in the cells,
 * every line gets a status, and the document gets a summary and totals.
 *
 * @param {{ key, item, uom?, po: {qty, price}, gr?: {qty}, invoice?: {qty, price} }[]} lines
 * @param {{ qtyPercent?, pricePercent?, priceAbsolute? }} tolerance   allowed differences
 * @param {'expanded'|'compact'} view    expanded: every value in its own column; compact: one
 *                                      column for the three quantities, one for the prices
 * @param {string[]} acceptedKeys       lines whose variance was accepted (status "accepted")
 * @param {(key, line, result) => void} onAccept   shows an "accept variance" button on lines that differ
 * @param {(line, result) => ReactNode} actions    own content for the last column
 * @param {(value) => string} formatter            amount / price format
 * @param {React.ReactNode} title
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, title, status, summary, counts,
 *        container, table, thead, header-cell, row, item, cell, footer, action
 *        (parts carry data-slot="three-way-match-<part>")
 * Defaults for every ThreeWayMatch can come from <ConfigProvider components={{ ThreeWayMatch: {...} }}>.
 */
export default function ThreeWayMatch(props) {
  const {
  lines = [],
  tolerance = {},
  view = 'expanded',
  acceptedKeys = [],
  onAccept,
  actions,
  formatter,
  title,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('ThreeWayMatch', props);
  const slot = slots('three-way-match', { className, style, classNames, styles });
  const statusProps = { 'data-slot': 'three-way-match-status', className: slot.cls('status'), style: slot.sty('status') };
  const locale = useComponentLocale('ThreeWayMatch', DEFAULT_LOCALE, localeProp);
  const fmtLocale = useFormatLocale();
  const money = formatter ?? ((v) => formatAmount(v, fmtLocale));
  const qty = (v) => formatAmount(v, { numberLocale: fmtLocale.numberLocale });
  const doc = useMemo(() => matchDocument(lines, tolerance, acceptedKeys), [lines, tolerance, acceptedKeys]);
  const hasActions = !!onAccept || !!actions;
  const compact = view === 'compact';

  const variance = (v) =>
    v === null ? (
      dash
    ) : v === 0 ? (
      <span className="text-ink/65 dark:text-ink-dark/65">0</span>
    ) : (
      <span className={v > 0 ? 'text-danger-strong dark:text-danger-light' : 'text-success-strong dark:text-success-light'}>
        {v > 0 ? '+' : '−'}
        {money(Math.abs(v))}
      </span>
    );

  const cell = (content, mark, extra) => <td {...slot('cell', cx(num, MARK[mark], extra))}>{content}</td>;

  const rowActions = (line, result) => {
    if (actions) return actions(line, result);
    if (onAccept && (result.status === 'tolerance' || result.status === 'mismatch'))
      return (
        <Button size="small" type="text" onClick={() => onAccept(line.key, line, result)}>
          {locale.accept}
        </Button>
      );
    return null;
  };

  const itemCell = (line, result) => (
    <th scope="row" {...slot('item', 'min-w-44 px-3 py-2 text-left align-top font-normal')}>
      <div className="font-medium">{line.item}</div>
      {(line.code || line.uom || result.partial) && (
        <div className="text-xs text-ink/65 dark:text-ink-dark/65">
          {[line.code, line.uom].filter(Boolean).join(' · ')}
          {result.partial && <span className="ml-1 text-amber-700 dark:text-warning">({locale.partial})</span>}
        </div>
      )}
    </th>
  );

  const rowProps = slot('row', 'border-b border-line align-top transition-colors last:border-b-0 hover:bg-black/[0.02] dark:border-line-dark dark:hover:bg-white/[0.03]');
  const counts = doc.counts;
  const total = doc.lines.length;

  return (
    <div {...rest} {...slot('root', 'overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}>
      <div {...slot('header', 'flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-page px-4 py-3 dark:border-line-dark dark:bg-page-dark')}>
        {title && <div {...slot('title', 'font-medium')}>{title}</div>}
        <StatusTag status={doc.status} label={locale.statuses[doc.status]} {...statusProps} />
        <span {...slot('summary', 'text-sm text-ink/65 dark:text-ink-dark/65')}>{locale.summary(counts, total)}</span>
        <span {...slot('counts', 'ml-auto flex flex-wrap gap-1.5')}>
          {['mismatch', 'tolerance', 'missing-gr', 'missing-invoice', 'accepted'].map((s) =>
            counts[s] ? <StatusTag key={s} status={s} label={`${counts[s]} ${locale.statuses[s].toLowerCase()}`} className="font-normal" /> : null
          )}
        </span>
      </div>

      <div {...slot('container', 'overflow-x-auto')}>
        <table {...slot('table', 'w-full border-collapse text-sm')}>
          <thead {...slot('thead', 'text-ink/70 dark:text-ink-dark/70')}>
            {compact ? (
              <tr className="border-b border-line dark:border-line-dark">
                <th {...slot('header-cell', th)}>{locale.item}</th>
                <th {...slot('header-cell', cx(th, 'text-right'))}>
                  {locale.ordered} / {locale.received} / {locale.billed}
                </th>
                <th {...slot('header-cell', cx(th, 'text-right'))}>
                  {locale.price} ({locale.po} → {locale.invoice})
                </th>
                <th {...slot('header-cell', cx(th, 'text-right'))}>{locale.variance}</th>
                <th {...slot('header-cell', th)}>{locale.status}</th>
                {hasActions && <th {...slot('header-cell', th)} aria-label={locale.accept} />}
              </tr>
            ) : (
              <>
                <tr className="text-xs">
                  <th className="px-3 pt-2" />
                  <th colSpan={3} className="border-l border-line px-3 pt-2 text-center font-medium dark:border-line-dark">
                    {locale.po}
                  </th>
                  <th className="border-l border-line px-3 pt-2 text-center font-medium dark:border-line-dark">{locale.gr}</th>
                  <th colSpan={3} className="border-l border-line px-3 pt-2 text-center font-medium dark:border-line-dark">
                    {locale.invoice}
                  </th>
                  <th colSpan={hasActions ? 3 : 2} className="border-l border-line px-3 pt-2 dark:border-line-dark" />
                </tr>
                <tr className="border-b border-line dark:border-line-dark">
                  <th {...slot('header-cell', th)}>{locale.item}</th>
                  <th {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>{locale.qty}</th>
                  <th {...slot('header-cell', cx(th, 'text-right'))}>{locale.price}</th>
                  <th {...slot('header-cell', cx(th, 'text-right'))}>{locale.amount}</th>
                  <th {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>{locale.qty}</th>
                  <th {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>{locale.qty}</th>
                  <th {...slot('header-cell', cx(th, 'text-right'))}>{locale.price}</th>
                  <th {...slot('header-cell', cx(th, 'text-right'))}>{locale.amount}</th>
                  <th {...slot('header-cell', cx(th, 'border-l border-line text-right dark:border-line-dark'))}>{locale.variance}</th>
                  <th {...slot('header-cell', th)}>{locale.status}</th>
                  {hasActions && <th {...slot('header-cell', th)} aria-label={locale.accept} />}
                </tr>
              </>
            )}
          </thead>
          <tbody>
            {/* the same row classes for every line, worked out once */}
            {doc.lines.map(({ line, result }) => {
              const { marks, amounts } = result;
              const gr = line.gr;
              const inv = line.invoice;
              return (
                <tr key={line.key} data-status={result.status} {...rowProps}>
                  {itemCell(line, result)}
                  {compact ? (
                    <>
                      <td {...slot('cell', num)}>
                        {qty(line.po.qty)} / <span className={cx('rounded px-0.5', MARK[marks.grQty])}>{gr ? qty(gr.qty) : '—'}</span> /{' '}
                        <span className={cx('rounded px-0.5', MARK[marks.invoiceQty])}>{inv ? qty(inv.qty) : '—'}</span>
                      </td>
                      <td {...slot('cell', num)}>
                        {money(line.po.price)}
                        {inv && (
                          <>
                            {' → '}
                            <span className={cx('rounded px-0.5', MARK[marks.invoicePrice])}>{money(inv.price)}</span>
                          </>
                        )}
                      </td>
                    </>
                  ) : (
                    <>
                      {cell(qty(line.po.qty), null, 'border-l border-line dark:border-line-dark')}
                      {cell(money(line.po.price))}
                      {cell(money(amounts.po))}
                      {cell(gr ? qty(gr.qty) : dash, marks.grQty, 'border-l border-line dark:border-line-dark')}
                      {cell(inv ? qty(inv.qty) : dash, marks.invoiceQty, 'border-l border-line dark:border-line-dark')}
                      {cell(inv ? money(inv.price) : dash, marks.invoicePrice)}
                      {cell(inv ? money(amounts.invoice) : dash)}
                    </>
                  )}
                  <td {...slot('cell', cx(num, !compact && 'border-l border-line dark:border-line-dark'))}>{variance(result.variance)}</td>
                  <td className="px-3 py-2">
                    <StatusTag status={result.status} label={locale.statuses[result.status]} {...statusProps} />
                  </td>
                  {hasActions && <td {...slot('action', 'px-2 py-1.5 text-right whitespace-nowrap')}>{rowActions(line, result)}</td>}
                </tr>
              );
            })}
          </tbody>
          <tfoot {...slot('footer', 'border-t-2 border-line bg-page font-medium dark:border-line-dark dark:bg-page-dark')}>
            <tr>
              <th scope="row" className="px-3 py-2 text-left">
                {locale.total}
              </th>
              {compact ? (
                <>
                  <td {...slot('cell', num)} />
                  <td {...slot('cell', num)}>
                    {money(doc.totals.po)} → {money(doc.totals.invoice)}
                  </td>
                </>
              ) : (
                <>
                  <td {...slot('cell', cx(num, 'border-l border-line dark:border-line-dark'))} />
                  <td {...slot('cell', num)} />
                  <td {...slot('cell', num)}>{money(doc.totals.po)}</td>
                  <td {...slot('cell', cx(num, 'border-l border-line dark:border-line-dark'))} />
                  <td {...slot('cell', cx(num, 'border-l border-line dark:border-line-dark'))} />
                  <td {...slot('cell', num)} />
                  <td {...slot('cell', num)}>{money(doc.totals.invoice)}</td>
                </>
              )}
              <td {...slot('cell', cx(num, !compact && 'border-l border-line dark:border-line-dark'))}>{variance(doc.totals.variance)}</td>
              <td colSpan={hasActions ? 2 : 1} className="px-3 py-2 text-xs font-normal text-ink/65 dark:text-ink-dark/65">
                {locale.toleranceNote(tolerance)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/**
 * The overall match result as one small badge, for a table cell or a list: the same status, icon
 * and colors as the ThreeWayMatch header, worked out from the same lines. Its tooltip (title) gives
 * the summary, e.g. "2 of 3 lines clear".
 *
 * @param {object[]} lines                 the lines, as for ThreeWayMatch
 * @param {object} tolerance / acceptedKeys   as for ThreeWayMatch
 * @param {'match'|'tolerance'|'mismatch'|'missing-gr'|'missing-invoice'|'accepted'} status
 *        a result worked out elsewhere; the lines are then not checked
 * @param {boolean} showCount              adds the clear lines, e.g. "2/3"
 * @param {object} locale                  ThreeWayMatch texts (statuses, summary)
 * The badge carries data-slot="three-way-match-badge"; defaults can come from
 * <ConfigProvider components={{ 'ThreeWayMatch.Badge': {...} }}>.
 */
export function MatchBadge(props) {
  const { lines, tolerance, acceptedKeys, status: statusProp, showCount = false, locale: localeProp, className, style, ...rest } = useComponentProps('ThreeWayMatch.Badge', props);
  const locale = useComponentLocale('ThreeWayMatch', DEFAULT_LOCALE, localeProp);
  const { status, clear, total, counts } = useMemo(() => matchOverview({ lines, tolerance, acceptedKeys, status: statusProp }), [lines, tolerance, acceptedKeys, statusProp]);
  const summary = total !== null && total > 0 ? locale.summary(counts, total) : undefined;
  return (
    <StatusTag status={status} label={locale.statuses[status] ?? status} title={summary} data-slot="three-way-match-badge" {...rest} className={className} style={style}>
      {showCount && summary && (
        <>
          <span aria-hidden="true" className="font-normal tabular-nums">
            · {clear}/{total}
          </span>
          <span className="sr-only">, {summary}</span>
        </>
      )}
    </StatusTag>
  );
}

ThreeWayMatch.StatusTag = StatusTag;
ThreeWayMatch.Badge = MatchBadge;
