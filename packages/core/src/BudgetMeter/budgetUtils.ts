/*
 * Budget math for BudgetMeter, kept free of React so tests/core/purchasing.test.js can run it.
 */

const num = (v: unknown): number => (Number.isFinite(v) ? (v as number) : 0);

/** A cost center's amounts. */
export interface BudgetAmounts {
  budget?: number | null;
  actual?: number | null;
  committed?: number | null;
  request?: number | null;
}

/** One part of the bar; start / width in % of the scale. */
export interface BudgetSegment {
  key: 'actual' | 'committed' | 'request';
  value: number;
  start: number;
  width: number;
}

/** Result of computeBudget. */
export interface BudgetBreakdown {
  budget: number;
  used: number;
  remaining: number;
  over: number;
  ratio: number;
  state: 'ok' | 'warning' | 'over';
  scale: number;
  segments: BudgetSegment[];
  budgetAt: number;
}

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
 * @param options.warnAt Share of the budget where the state turns 'warning' (0.9).
 */
export function computeBudget(
  { budget, actual, committed, request }: BudgetAmounts = {},
  { warnAt = 0.9 }: { warnAt?: number } = {},
): BudgetBreakdown {
  const b = Math.max(0, num(budget));
  const parts: [BudgetSegment['key'], number][] = [
    ['actual', Math.max(0, num(actual))],
    ['committed', Math.max(0, num(committed))],
    ['request', Math.max(0, num(request))],
  ];
  const used = parts.reduce((s, [, v]) => s + v, 0);
  const remaining = b - used;
  const scale = Math.max(b, used) || 1;
  let at = 0;
  const segments = parts.map(([key, value]): BudgetSegment => {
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
export function sumBudgets(items: BudgetAmounts[] = []): { budget: number; actual: number; committed: number; request: number } {
  const total = { budget: 0, actual: 0, committed: 0, request: 0 };
  for (const it of items) for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += Math.max(0, num(it[k]));
  return total;
}
