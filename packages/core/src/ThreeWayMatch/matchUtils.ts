/*
 * Three-way match math (purchase order vs goods receipt vs invoice), kept free of React so
 * tests/core/threeWayMatch.test.js can run it.
 *
 * A line: { key, item, uom?, po: { qty, price }, gr?: { qty } | null, invoice?: { qty, price } | null }
 * The goods receipt only counts quantities; it is valued at the PO price.
 */

/** Status of a line or document. */
export type MatchStatus = 'mismatch' | 'missing-gr' | 'missing-invoice' | 'tolerance' | 'accepted' | 'match';

/** How a single difference was judged. */
export type MatchMark = 'ok' | 'tolerance' | 'mismatch';

/** One line to match (see above). */
export interface MatchLineInput {
  key?: unknown;
  item?: unknown;
  uom?: unknown;
  po?: { qty?: number; price?: number } | null;
  gr?: { qty: number } | null;
  invoice?: { qty: number; price: number } | null;
  accepted?: boolean;
}

/** Allowed differences: percents of the base, and an absolute price difference. */
export interface MatchTolerance {
  qtyPercent?: number;
  pricePercent?: number;
  priceAbsolute?: number;
}

/** Result of matchLine. */
export interface MatchLineResult {
  status: MatchStatus;
  partial: boolean;
  amounts: { po: number; gr: number | null; invoice: number | null };
  variance: number | null;
  diffs: { received: number | null; billed: number | null; price: number | null };
  marks: { grQty: MatchMark | null; invoiceQty: MatchMark | null; invoicePrice: MatchMark | null };
}

/** Totals of a document. */
export interface MatchTotals {
  po: number;
  gr: number;
  invoice: number;
  variance: number;
}

/** Status order, worst first; the document's status is its worst line. */
export const STATUS_ORDER: MatchStatus[] = ['mismatch', 'missing-gr', 'missing-invoice', 'tolerance', 'accepted', 'match'];

const round = (v: number): number => Math.round(v * 1e6) / 1e6;

/**
 * Is a difference allowed? Within `percent` % of `base`, or within `absolute`, whichever is larger.
 * Returns 'ok' (no difference), 'tolerance' (allowed) or 'mismatch'.
 */
export function judge(diff: number, base: number, { percent = 0, absolute = 0 }: { percent?: number; absolute?: number } = {}): MatchMark {
  if (Math.abs(diff) < 1e-9) return 'ok';
  const allowed = Math.max((Math.abs(base) * percent) / 100, absolute);
  return Math.abs(diff) <= allowed + 1e-9 ? 'tolerance' : 'mismatch';
}

const worst = (...marks: (MatchMark | null)[]): MatchMark => (marks.includes('mismatch') ? 'mismatch' : marks.includes('tolerance') ? 'tolerance' : 'ok');

/**
 * Checks one line.
 * tolerance: { qtyPercent, pricePercent, priceAbsolute }
 * Returns {
 *   status, partial (received less than ordered),
 *   amounts: { po, gr, invoice }, variance (invoice amount - received value at PO price),
 *   diffs: { received: gr - po qty, billed: invoice - gr qty, price: invoice - po price },
 *   marks: { grQty, invoiceQty, invoicePrice } each 'ok' | 'tolerance' | 'mismatch' (or null when missing)
 * }
 */
export function matchLine(line: MatchLineInput, tolerance: MatchTolerance = {}): MatchLineResult {
  const { qtyPercent = 0, pricePercent = 0, priceAbsolute = 0 } = tolerance;
  const po = { qty: line.po?.qty ?? 0, price: line.po?.price ?? 0 };
  const gr = line.gr ?? null;
  const inv = line.invoice ?? null;

  const amounts = {
    po: round(po.qty * po.price),
    gr: gr ? round(gr.qty * po.price) : null,
    invoice: inv ? round(inv.qty * inv.price) : null,
  };
  const diffs = {
    received: gr ? round(gr.qty - po.qty) : null,
    billed: gr && inv ? round(inv.qty - gr.qty) : null,
    price: inv ? round(inv.price - po.price) : null,
  };
  // receiving less than ordered is a partial delivery, not an error; receiving more is checked
  // (each diff below is a number whenever the guard in front of it holds)
  const grQty: MatchMark | null = gr ? ((diffs.received as number) > 0 ? judge(diffs.received as number, po.qty, { percent: qtyPercent }) : 'ok') : null;
  const invoiceQty: MatchMark | null = inv && gr ? judge(diffs.billed as number, gr.qty, { percent: qtyPercent }) : inv ? 'ok' : null;
  const invoicePrice: MatchMark | null = inv ? judge(diffs.price as number, po.price, { percent: pricePercent, absolute: priceAbsolute }) : null;

  let status: MatchStatus;
  if (!gr && inv) status = 'missing-gr';
  else if (!gr) status = 'missing-gr';
  else if (!inv) status = 'missing-invoice';
  else {
    const w = worst(grQty, invoiceQty, invoicePrice);
    status = w === 'ok' ? 'match' : w;
  }
  if (status !== 'match' && line.accepted) status = 'accepted';

  return {
    status,
    partial: !!gr && (diffs.received as number) < 0,
    amounts,
    variance: amounts.invoice !== null && amounts.gr !== null ? round(amounts.invoice - amounts.gr) : null,
    diffs,
    marks: { grQty, invoiceQty, invoicePrice },
  };
}

/**
 * Checks every line and sums them up.
 * acceptedKeys: lines whose variance was accepted by the user (status 'accepted').
 * Returns { lines: [{ line, result }], counts: { [status]: n }, totals: { po, gr, invoice, variance }, status }
 */
export function matchDocument<L extends MatchLineInput>(
  lines: L[] = [],
  tolerance: MatchTolerance = {},
  acceptedKeys: unknown[] = [],
): { lines: { line: L; result: MatchLineResult }[]; counts: Record<MatchStatus, number>; totals: MatchTotals; status: MatchStatus } {
  const accepted = new Set(acceptedKeys);
  const rows = lines.map((line) => ({ line, result: matchLine(accepted.has(line.key) ? { ...line, accepted: true } : line, tolerance) }));
  const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<MatchStatus, number>;
  const totals: MatchTotals = { po: 0, gr: 0, invoice: 0, variance: 0 };
  for (const { result } of rows) {
    counts[result.status]++;
    totals.po += result.amounts.po;
    totals.gr += result.amounts.gr ?? 0;
    totals.invoice += result.amounts.invoice ?? 0;
    totals.variance += result.variance ?? 0;
  }
  for (const k of Object.keys(totals) as (keyof MatchTotals)[]) totals[k] = round(totals[k]);
  // every row adds to one of the counts, so a non-empty list always finds a status
  const status = rows.length ? (STATUS_ORDER.find((s) => counts[s] > 0) as MatchStatus) : 'match';
  return { lines: rows, counts, totals, status };
}

/**
 * The document's overall result for a compact badge (e.g. a table cell): { status, clear, total, counts },
 * where clear counts lines that match or whose variance was accepted. With `status` given (worked
 * out elsewhere, e.g. on the server) the lines are not checked and clear / total are null.
 */
export function matchOverview({
  lines,
  tolerance = {},
  acceptedKeys = [],
  status,
}: { lines?: MatchLineInput[] | null; tolerance?: MatchTolerance; acceptedKeys?: unknown[]; status?: MatchStatus | (string & {}) } = {}):
  | { status: MatchStatus | (string & {}); clear: null; total: null; counts: null }
  | { status: MatchStatus; clear: number; total: number; counts: Record<MatchStatus, number> } {
  if (status) return { status, clear: null, total: null, counts: null };
  const doc = matchDocument(lines ?? [], tolerance, acceptedKeys);
  return { status: doc.status, clear: doc.counts.match + doc.counts.accepted, total: doc.lines.length, counts: doc.counts };
}
