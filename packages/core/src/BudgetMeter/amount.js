/*
 * Number / money formatting shared by the purchasing components (BudgetMeter, ThreeWayMatch,
 * ApprovalInbox). Pure, so tests can run it.
 */

/**
 * "12,450,000" / "Rp 12.450.000" from a number.
 * opts: { numberLocale, currency, digits } (from ConfigProvider locale.global, or the component).
 * @param {number | bigint | null | undefined} value
 * @param {object} [options]
 * @param {string} [options.numberLocale] e.g. 'id-ID'.
 * @param {string} [options.currency] ISO code, e.g. 'IDR'; none for a plain number.
 * @param {number} [options.digits] Maximum decimals (default 0 with a currency, 2 without).
 * @returns {string} '' for null / undefined / NaN.
 */
export function formatAmount(value, { numberLocale, currency, digits } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  try {
    const options = currency ? { style: 'currency', currency, maximumFractionDigits: digits ?? 0 } : { maximumFractionDigits: digits ?? 2 };
    return new Intl.NumberFormat(numberLocale, options).format(value);
  } catch {
    return String(value);
  }
}

/** Percentage text, e.g. 0.4567 -> "45.7%" (one decimal below 10%, none above).
 * @param {number} ratio
 * @param {string} [numberLocale]
 * @returns {string}
 */
export function formatPercent(ratio, numberLocale) {
  if (!Number.isFinite(ratio)) return '';
  const pct = ratio * 100;
  const digits = Math.abs(pct) < 10 && pct !== 0 ? 1 : 0;
  try {
    return `${new Intl.NumberFormat(numberLocale, { maximumFractionDigits: digits }).format(pct)}%`;
  } catch {
    return `${pct.toFixed(digits)}%`;
  }
}
