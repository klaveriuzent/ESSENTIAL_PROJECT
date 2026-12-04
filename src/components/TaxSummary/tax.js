// Indonesian invoice tax breakdown: discount, DPP, PPN (VAT) and PPh withholding (plain .js so node:test can check it).
// Rates are options, not policy: the app is responsible for the rules that apply to its documents.

import { amountOf } from '../LineItems/lineItems.js';

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Withholding presets for the `pph` option ('23', '4(2)', '22'); override the rate when it differs. */
export const PPH_PRESETS = {
  23: { label: 'PPh 23', rate: 0.02 },
  '4(2)': { label: 'PPh 4(2)', rate: 0.1 },
  22: { label: 'PPh 22', rate: 0.015 },
};

/**
 * Rounds to `precision` decimals with 'round' (half away from zero), 'floor' or 'ceil'.
 * Float noise is removed first, so 100000 * 0.11 ceils to 11000, not 11001.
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

/** The `pph` option as a list of { key, label, rate, base }. */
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

/** 11/12 -> "11/12", 1 -> "1"; null when no small fraction matches. */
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
 * @param {number|{qty?,price?,amount?}[]} input  the subtotal, or lines (amount, or qty x price as in LineItems)
 * @param {object} [options]
 * @param {number} [options.ppnRate=0.11]  PPN (VAT) rate; 0 for none
 * @param {number|{ratio:number,label?:string}} [options.dpp=1]  DPP ratio ("DPP nilai lain"), e.g. { ratio: 11/12 } with ppnRate 0.12
 * @param {boolean} [options.inclusive=false]  prices already include PPN
 * @param {number} [options.discount=0]  amount, or a fraction (0.05 = 5%) with discountType 'percent'; taken off before tax
 * @param {'amount'|'percent'} [options.discountType='amount']
 * @param {number|string|object|Array} [options.pph]  withholding deducted from the payable amount:
 *        a rate (0.02), a preset key ('23', '4(2)', '22'), { type?, label?, rate?, base?: 'net'|'dpp' }, or a list of them
 * @param {'round'|'floor'|'ceil'} [options.rounding='round']  applied to every computed amount
 * @param {number} [options.precision=0]  decimals kept (0 = whole rupiah)
 * @param {boolean} [options.showDpp=false]  always include the DPP row
 * @returns {{subtotal, discount, net, dpp, ppn, total, pph, payable, pphLines, rows}}
 *          net = price after discount without PPN; total = net + PPN; payable = total - pph.
 *          rows = [{ key, type, value, rate?, label?, negative?, strong? }] for display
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
    ? R(input.reduce((s, row) => s + (typeof row?.amount === 'number' ? num(row.amount) : amountOf(row, precision)), 0))
    : R(num(input));
  const discount = R(Math.min(subtotal, discountType === 'percent' ? subtotal * num(discountValue) : num(discountValue)));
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
