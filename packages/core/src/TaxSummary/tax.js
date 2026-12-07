// Indonesian invoice tax breakdown: discount, DPP, PPN (VAT) and PPh withholding (plain .js so node:test can check it).
// Rates are options, not policy: the app is responsible for the rules that apply to its documents.

import { amountOf, isAmount, toAmount } from '../LineItems/lineItems.js';

// numbers and numeric text ("12.5") count; NaN, Infinity and other values are 0
const num = toAmount;

/** @typedef {'round' | 'floor' | 'ceil'} RoundingMode */

/**
 * One withholding (PPh) entry of the `pph` option.
 * @typedef {object} PphOption
 * @property {string} [key]
 * @property {string | number} [type] A preset key: '23', '4(2)' or '22'.
 * @property {string} [label]
 * @property {number} [rate] e.g. 0.02; overrides the preset's rate.
 * @property {'net' | 'dpp'} [base] Amount the rate applies to (default 'net').
 */

/** @typedef {number | string | PphOption} PphInput A rate (0.02), a preset key ('23') or an entry. */

/** @typedef {{ key: string, label: string | undefined, rate: number, base: 'net' | 'dpp' }} PphLine */

/**
 * @typedef {object} TaxOptions
 * @property {number} [ppnRate] PPN (VAT) rate, default 0.11; 0 for none.
 * @property {number | { ratio: number, label?: string }} [dpp] DPP ratio ("DPP nilai lain"), default 1.
 * @property {boolean} [inclusive] Prices already include PPN.
 * @property {number} [discount] An amount, or a fraction (0.05 = 5%) with discountType 'percent'.
 * @property {'amount' | 'percent'} [discountType]
 * @property {PphInput | PphInput[] | null | false} [pph] Withholding deducted from the payable amount.
 * @property {RoundingMode} [rounding] Applied to every computed amount (default 'round').
 * @property {number} [precision] Decimals kept (default 0 = whole rupiah).
 * @property {boolean} [showDpp] Always include the DPP row.
 */

/**
 * @typedef {object} TaxRow A row for display.
 * @property {string} key
 * @property {'subtotal' | 'discount' | 'net' | 'dpp' | 'ppn' | 'total' | 'pph' | 'payable'} type
 * @property {number} value
 * @property {number} [rate]
 * @property {number} [ratio]
 * @property {string | null} [label]
 * @property {boolean} [negative]
 * @property {boolean} [strong]
 */

/**
 * @typedef {object} TaxResult
 * @property {number} subtotal
 * @property {number} discount
 * @property {number} net Price after discount, without PPN.
 * @property {number} dpp
 * @property {number} ppn
 * @property {number} total net + PPN.
 * @property {number} pph
 * @property {number} payable total - pph.
 * @property {Array<PphLine & { amount: number }>} pphLines
 * @property {TaxRow[]} rows
 */

/**
 * Withholding presets for the `pph` option ('23', '4(2)', '22'); override the rate when it differs.
 * @type {Record<string, { label: string, rate: number }>}
 */
export const PPH_PRESETS = {
  23: { label: 'PPh 23', rate: 0.02 },
  '4(2)': { label: 'PPh 4(2)', rate: 0.1 },
  22: { label: 'PPh 22', rate: 0.015 },
};

/**
 * Rounds to `precision` decimals with 'round' (half away from zero), 'floor' or 'ceil'.
 * Float noise is removed first, so 100000 * 0.11 ceils to 11000, not 11001.
 * @param {number} value
 * @param {RoundingMode} [mode]
 * @param {number} [precision]
 * @returns {number}
 */
export function roundAmount(value, mode = 'round', precision = 0) {
  const f = 10 ** precision;
  const v = Number((num(value) * f).toFixed(6));
  let r;
  if (mode === 'floor') r = Math.floor(v);
  else if (mode === 'ceil') r = Math.ceil(v);
  else r = Math.sign(v) * Math.round(Math.abs(v));
  return r / f + 0; // + 0 turns -0 into 0
}

/**
 * The `pph` option as a list of { key, label, rate, base }.
 * @param {PphInput | PphInput[] | null | false | undefined} pph
 * @returns {PphLine[]}
 */
export function normalizePph(pph) {
  if (pph == null || pph === false) return [];
  const list = Array.isArray(pph) ? pph : [pph];
  return list.map((p, i) => {
    const item = typeof p === 'number' ? { rate: p } : typeof p === 'string' ? { type: p } : { ...p };
    const preset = item.type != null ? PPH_PRESETS[item.type] : undefined;
    if (item.type != null && !preset && item.rate == null) throw new TypeError(`computeTax: unknown PPh type "${item.type}" without a rate`);
    return {
      key: item.key ?? `pph-${i}`,
      label: item.label ?? preset?.label,
      rate: num(item.rate ?? preset?.rate),
      base: item.base ?? 'net',
    };
  });
}

/**
 * 11/12 -> "11/12", 1 -> "1"; null when no small fraction matches.
 * @param {number} ratio
 * @returns {string | null}
 */
export function ratioLabel(ratio) {
  if (Number.isInteger(ratio)) return String(ratio);
  for (let d = 2; d <= 100; d++) {
    const n = Math.round(ratio * d);
    if (Math.abs(n / d - ratio) < 1e-9) return `${n}/${d}`;
  }
  return null;
}

/**
 * Invoice totals with Indonesian taxes.
 *
 * options:
 *   ppnRate (0.11)  PPN (VAT) rate; 0 for none
 *   dpp (1)  DPP ratio ("DPP nilai lain"), e.g. { ratio: 11/12 } with ppnRate 0.12
 *   inclusive (false)  prices already include PPN
 *   discount (0)  amount, or a fraction (0.05 = 5%) with discountType 'percent'; taken off before tax
 *   pph  withholding deducted from the payable amount: a rate (0.02), a preset key ('23', '4(2)', '22'),
 *        { type?, label?, rate?, base?: 'net'|'dpp' }, or a list of them
 *   rounding ('round')  applied to every computed amount; precision (0)  decimals kept
 *   showDpp (false)  always include the DPP row
 * Result: net = price after discount without PPN; total = net + PPN; payable = total - pph;
 * rows = [{ key, type, value, rate?, label?, negative?, strong? }] for display.
 *
 * @param {number | Array<{ qty?: number | null, price?: number | null, amount?: number | null }>} input  the subtotal, or lines (amount, or qty x price as in LineItems)
 * @param {TaxOptions} [options]
 * @returns {TaxResult}
 */
export function computeTax(input, options = {}) {
  const {
    ppnRate = 0.11,
    dpp: dppOption = 1,
    inclusive = false,
    discount: discountValue = 0,
    discountType = 'amount',
    pph: pphOption,
    rounding = 'round',
    precision = 0,
    showDpp = false,
  } = options;
  const R = (v) => roundAmount(v, rounding, precision);
  const ratio = typeof dppOption === 'number' ? dppOption : num(dppOption?.ratio ?? 1);
  const rate = num(ppnRate);

  const subtotal = Array.isArray(input)
    ? R(input.reduce((s, row) => s + (isAmount(row?.amount) ? num(row.amount) : amountOf(row, precision)), 0))
    : R(num(input));
  // never below 0 (a negative discount must not raise the total) nor above the subtotal
  const discount = R(Math.max(0, Math.min(subtotal, discountType === 'percent' ? subtotal * num(discountValue) : num(discountValue))));
  const afterDiscount = subtotal - discount;

  let net;
  let ppn;
  if (inclusive) {
    net = R(afterDiscount / (1 + ratio * rate));
    ppn = R(afterDiscount - net);
  } else {
    net = afterDiscount;
  }
  const dpp = R(net * ratio);
  if (!inclusive) ppn = R(dpp * rate);
  const total = R(net + ppn);

  const pphLines = normalizePph(pphOption).map((p) => ({ ...p, amount: R((p.base === 'dpp' ? dpp : net) * p.rate) }));
  const pph = R(pphLines.reduce((s, p) => s + p.amount, 0));
  const payable = R(total - pph);

  const rows = [{ key: 'subtotal', type: 'subtotal', value: subtotal }];
  if (discount > 0) rows.push({ key: 'discount', type: 'discount', value: discount, negative: true, ...(discountType === 'percent' ? { rate: num(discountValue) } : {}) });
  if (inclusive && rate > 0) rows.push({ key: 'net', type: 'net', value: net });
  if (ratio !== 1 || showDpp) rows.push({ key: 'dpp', type: 'dpp', value: dpp, ratio, label: (typeof dppOption === 'object' && dppOption?.label) || (ratio !== 1 ? ratioLabel(ratio) : null) });
  if (rate > 0) rows.push({ key: 'ppn', type: 'ppn', value: ppn, rate });
  rows.push({ key: 'total', type: 'total', value: total, strong: pphLines.length === 0 });
  for (const p of pphLines) rows.push({ key: p.key, type: 'pph', value: p.amount, rate: p.rate, label: p.label, negative: true });
  if (pphLines.length) rows.push({ key: 'payable', type: 'payable', value: payable, strong: true });

  return { subtotal, discount, net, dpp, ppn, total, pph, payable, pphLines, rows };
}

export default computeTax;
