// Totals for LineItems (plain .js so node:test can check it).

const NUMERIC_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)$/;
/**
 * Whether a value counts as a number in totals: a finite number, or text that is a plain decimal number ("5", "12.5").
 * @type {(v: unknown) => boolean}
 */
export const isAmount = (v) => (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && NUMERIC_TEXT.test(v.trim()));
/**
 * A value as a number for totals: numbers and numeric text ("12.5") as they are; NaN, Infinity and anything else 0.
 * @type {(v: unknown) => number}
 */
export const toAmount = (v) => (isAmount(v) ? Number(typeof v === 'string' ? v.trim() : v) : 0);
const num = toAmount;
const round = (v, precision) => {
  const f = 10 ** precision;
  return Math.round(v * f) / f;
};

/** @typedef {{ qty?: number | string | null, price?: number | string | null }} LineAmountInput One line: quantity and unit price (numeric text such as "12.5" counts). */

/**
 * Amount of one line: quantity x unit price (missing values count as 0).
 * @type {(row: LineAmountInput | null | undefined, precision?: number) => number}
 */
export const amountOf = (row, precision = 0) => round(num(row?.qty) * num(row?.price), precision);

/**
 * Subtotal of all lines, discount (an amount, or a fraction like 0.05 when discountType is 'percent';
 * never below 0 or above the subtotal, so a negative discount cannot raise the total),
 * tax on what remains (taxRate 0.11 = PPN 11%), and the grand total. Each step is rounded to `precision`.
 * @param {LineAmountInput[] | null | undefined} rows
 * @param {{ taxRate?: number, discount?: number, discountType?: 'amount' | 'percent', precision?: number }} [options]
 * @returns {{ subtotal: number, discount: number, tax: number, total: number }}
 */
export function totals(rows, { taxRate = 0, discount = 0, discountType = 'amount', precision = 0 } = {}) {
  const subtotal = round((rows ?? []).reduce((sum, r) => sum + amountOf(r, precision), 0), precision);
  const off = round(Math.max(0, Math.min(subtotal, discountType === 'percent' ? subtotal * num(discount) : num(discount))), precision);
  const taxable = subtotal - off;
  const tax = round(taxable * num(taxRate), precision);
  return { subtotal, discount: off, tax, total: round(taxable + tax, precision) };
}

let seq = 0;
/** A key for a new line that stays unique within the page session. */
export const newLineKey = () => `line-${Date.now().toString(36)}-${(seq++).toString(36)}`;
