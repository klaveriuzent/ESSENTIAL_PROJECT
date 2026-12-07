/*
 * Number / money formatting shared by the purchasing components (BudgetMeter, ThreeWayMatch,
 * ApprovalInbox). Pure, so tests can run it.
 */

/** Options of formatAmount. */
export interface AmountFormatOptions {
  /** e.g. 'id-ID'. */
  numberLocale?: string;
  /** ISO code, e.g. 'IDR'; none for a plain number. */
  currency?: string;
  /** Maximum decimals (default 0 with a currency, 2 without). */
  digits?: number;
}

/**
 * "12,450,000" / "Rp 12.450.000" from a number.
 * opts: { numberLocale, currency, digits } (from ConfigProvider locale.global, or the component).
 * @param value
 * @param options.numberLocale e.g. 'id-ID'.
 * @param options.currency ISO code, e.g. 'IDR'; none for a plain number.
 * @param options.digits Maximum decimals (default 0 with a currency, 2 without).
 * @returns '' for null / undefined / NaN.
 */
export function formatAmount(
  value: number | bigint | null | undefined,
  { numberLocale, currency, digits }: AmountFormatOptions = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '';
  try {
    const options: Intl.NumberFormatOptions = currency ? { style: 'currency', currency, maximumFractionDigits: digits ?? 0 } : { maximumFractionDigits: digits ?? 2 };
    return new Intl.NumberFormat(numberLocale, options).format(value);
  } catch {
    return String(value);
  }
}

/** Percentage text, e.g. 0.4567 -> "45.7%" (one decimal below 10%, none above).
 */
export function formatPercent(ratio: number, numberLocale?: string): string {
  if (!Number.isFinite(ratio)) return '';
  const pct = ratio * 100;
  const digits = Math.abs(pct) < 10 && pct !== 0 ? 1 : 0;
  try {
    return `${new Intl.NumberFormat(numberLocale, { maximumFractionDigits: digits }).format(pct)}%`;
  } catch {
    return `${pct.toFixed(digits)}%`;
  }
}
