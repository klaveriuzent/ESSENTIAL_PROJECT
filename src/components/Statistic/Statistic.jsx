/** Formats numbers: precision + thousands separator. Non-numeric values are shown as-is. */
function formatValue(value, precision, groupSeparator, decimalSeparator) {
  const num = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (Number.isNaN(num)) return { int: value, decimal: '' };
  // toFixed only accepts 0..100; anything else (negative, NaN) would throw and break the page
  const digits = Number.isFinite(precision) ? Math.min(100, Math.max(0, Math.trunc(precision))) : undefined;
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
 * @param {object} valueStyle        style of the value, e.g. { color: 'var(--color-success)' }
 * @param {(value) => React.ReactNode} formatter  fully custom value rendering
 * @param {boolean} loading
 */
export default function Statistic({
  title,
  value,
  prefix,
  suffix,
  precision,
  groupSeparator = ',',
  decimalSeparator = '.',
  valueStyle,
  formatter,
  loading = false,
  className,
}) {
  const { int, decimal } = formatValue(value, precision, groupSeparator, decimalSeparator);
  return (
    <div className={className}>
      {title && <div className="mb-1 text-sm text-ink/60 dark:text-ink-dark/60">{title}</div>}
      {loading ? (
        <div className="h-8 w-32 animate-pulse rounded bg-black/10 dark:bg-white/10" aria-busy="true" />
      ) : (
        <div className="flex flex-wrap items-center text-2xl leading-8 font-medium break-words tabular-nums" style={valueStyle}>
          {prefix && <span className="mr-1 inline-flex items-center [&_svg]:size-5">{prefix}</span>}
          {formatter ? (
            formatter(value)
          ) : (
            <span>
              {int}
              {decimal && <span className="text-base">{decimal}</span>}
            </span>
          )}
          {suffix && <span className="ml-1 inline-flex items-center text-base [&_svg]:size-5">{suffix}</span>}
        </div>
      )}
    </div>
  );
}
