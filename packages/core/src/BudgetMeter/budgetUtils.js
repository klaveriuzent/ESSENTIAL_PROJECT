/*
 * Budget math for BudgetMeter, kept free of React so tests/budgetMeter.test.js can run it.
 */

const num = (v) => (Number.isFinite(v) ? v : 0);

/**
 * Splits a cost center's budget into what is spent, committed (open POs), requested (the pending PR)
 * and what remains.
 *
 * Returns {
 *   budget, used (spent + committed + request), remaining (negative when over), over (amount past budget),
 *   ratio (used / budget), state: 'ok' | 'warning' | 'over',
 *   scale: the amount drawn as the full bar (the budget, or the total when it goes past),
 *   segments: [{ key, value, start, width }] with start / width in % of the scale,
 *   budgetAt: % of the scale where the budget line sits (100 unless over)
 * }
 * @param {{ budget?: number | null, actual?: number | null, committed?: number | null, request?: number | null }} [amounts]
 * @param {{ warnAt?: number }} [options] Share of the budget where the state turns 'warning' (0.9).
 */
export function computeBudget({ budget, actual, committed, request } = {}, { warnAt = 0.9 } = {}) {
  const b = Math.max(0, num(budget));
  const parts = [
    ['actual', Math.max(0, num(actual))],
    ['committed', Math.max(0, num(committed))],
    ['request', Math.max(0, num(request))],
  ];
  const used = parts.reduce((s, [, v]) => s + v, 0);
  const remaining = b - used;
  const scale = Math.max(b, used) || 1;
  let at = 0;
  const segments = parts.map(([key, value]) => {
    const seg = { key, value, start: (at / scale) * 100, width: (value / scale) * 100 };
    at += value;
    return seg;
  });
  const ratio = b > 0 ? used / b : used > 0 ? Infinity : 0;
  const state = used > b ? 'over' : ratio >= warnAt ? 'warning' : 'ok';
  return {
    budget: b,
    used,
    remaining,
    over: Math.max(0, used - b),
    ratio,
    state,
    scale,
    segments,
    budgetAt: (b / scale) * 100,
  };
}

/** Totals of several cost centers, for a summary line above a BudgetMeter list. */
export function sumBudgets(items = []) {
  const total = { budget: 0, actual: 0, committed: 0, request: 0 };
  for (const it of items) for (const k of Object.keys(total)) total[k] += Math.max(0, num(it[k]));
  return total;
}
