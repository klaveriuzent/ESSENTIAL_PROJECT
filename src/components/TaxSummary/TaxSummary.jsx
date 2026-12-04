import { cx } from '../../lib/cx.js';
import AmountInWords from '../AmountInWords/AmountInWords.jsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import { formatAmount } from '../CurrencyInput/currency.js';
import { computeTax } from './tax.js';

const DEFAULT_LOCALE = {
  subtotal: 'Subtotal',
  discount: 'Discount',
  net: 'Price before VAT',
  dpp: 'Tax base',
  ppn: 'VAT',
  total: 'Total',
  pph: 'Withholding tax',
  payable: 'Amount payable',
  inWords: 'In words',
  inclusiveNote: 'Prices include VAT',
};

/**
 * Invoice totals with Indonesian taxes, right-aligned: subtotal, discount, DPP, PPN, total, PPh
 * withheld and the amount payable, optionally with the amount in words. Pass `lines` (e.g. the
 * LineItems value) or a `subtotal`, plus the tax options; or a ready breakdown from computeTax().
 * Rates are options: the app decides which rules apply.
 *
 * @param {{qty?,price?,amount?}[]} lines   lines to add up (amount, or qty x price)
 * @param {number} subtotal                 used when there are no lines
 * @param {object} value                    a computeTax() result; overrides lines / subtotal / tax options
 * @param {number} ppnRate                  default 0.11; 0 hides the PPN row
 * @param {number|{ratio,label?}} dpp       DPP ratio ("DPP nilai lain"), e.g. { ratio: 11/12 } with ppnRate 0.12
 * @param {boolean} inclusive               prices already include PPN
 * @param {number} discount / discountType  'amount' (default) or 'percent' (0.05 = 5%); before tax
 * @param {number|string|object|Array} pph  withholding: 0.02, '23', '4(2)', { label, rate, base }, or a list
 * @param {'round'|'floor'|'ceil'} rounding default 'round'
 * @param {number} precision                decimal places, default 0 (whole rupiah)
 * @param {boolean} showDpp                 always show the DPP row
 * @param {string} currency                 prefix of money values, default ConfigProvider currencySymbol or "Rp"
 * @param {boolean|'total'|'payable'} inWords  add the amount in words; true = payable (or total without PPh)
 * @param {object} wordsProps               AmountInWords props (lang, currency, suffix, capitalize, ...)
 * @param {object} locale                   override texts
 */
export default function TaxSummary({
  lines,
  subtotal,
  value,
  ppnRate = 0.11,
  dpp,
  inclusive = false,
  discount = 0,
  discountType = 'amount',
  pph,
  rounding = 'round',
  precision = 0,
  showDpp = false,
  currency: currencyProp,
  inWords = false,
  wordsProps,
  locale: localeProp,
  className,
  ...rest
}) {
  const locale = useComponentLocale('TaxSummary', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const currency = currencyProp === undefined ? (fmt.currencySymbol ?? 'Rp') : currencyProp;
  const sep = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const money = (n) => `${currency ? `${currency} ` : ''}${formatAmount(n, { precision, ...sep })}`;
  const pct = (r) => `${String(Math.round(r * 10000) / 100).replace('.', sep.decimal)}%`;

  const sum =
    value ??
    computeTax(Array.isArray(lines) ? lines : (subtotal ?? 0), { ppnRate, dpp, inclusive, discount, discountType, pph, rounding, precision, showDpp });

  const labelOf = (row) => {
    switch (row.type) {
      case 'discount':
        return row.rate != null ? `${locale.discount} ${pct(row.rate)}` : locale.discount;
      case 'dpp':
        return row.label ? `${locale.dpp} (${row.label})` : locale.dpp;
      case 'ppn':
        return `${locale.ppn} ${pct(row.rate)}`;
      case 'pph':
        return row.label ? `${row.label} (${pct(row.rate)})` : `${locale.pph} ${pct(row.rate)}`;
      default:
        return locale[row.type] ?? row.type;
    }
  };

  const wordsKey = inWords === true ? (sum.pphLines?.length ? 'payable' : 'total') : inWords || null;

  return (
    <div className={cx('flex justify-end text-ink dark:text-ink-dark', className)} {...rest}>
      <div className="w-full max-w-sm">
        <dl className="text-sm">
          {sum.rows.map((row) => (
            <div
              key={row.key}
              className={cx(
                'flex items-baseline justify-between gap-4 py-1',
                (row.type === 'total' || row.type === 'payable') && 'mt-1 border-t border-line pt-2 dark:border-line-dark',
                row.strong && 'font-semibold',
              )}
            >
              <dt className={cx(!row.strong && 'text-ink/65 dark:text-ink-dark/65')}>{labelOf(row)}</dt>
              <dd className={cx('tabular-nums', row.strong && 'text-base')}>
                {row.negative ? `- ${money(row.value)}` : money(row.value)}
              </dd>
            </div>
          ))}
        </dl>
        {inclusive && !value && <p className="mt-1 text-right text-xs text-ink/65 dark:text-ink-dark/65">{locale.inclusiveNote}</p>}
        {wordsKey && (
          <AmountInWords
            value={sum[wordsKey]}
            label={locale.inWords}
            precision={precision}
            {...wordsProps}
            className={cx('mt-2 border-t border-line pt-2 text-right dark:border-line-dark', wordsProps?.className)}
          />
        )}
      </div>
    </div>
  );
}
