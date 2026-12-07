// Approval matrix logic for ApprovalMatrix (plain .js so node:test can check it).
//
// Value (JSON-serializable):
//   { rules: [{ key, label?, match: { type?, costCenter?, category? }, bands: [
//       { key, from, to, steps: [{ key, title, approvers: [{ name, description?, avatar? }], mode: 'all' | 'any' }] }
//   ] }] }
// A band covers amounts above `from` up to and including `to` (the first band also includes its `from`);
// to: null = no upper limit. Steps run one after another; the approvers inside a step decide in
// parallel: all of them ('all') or any one of them ('any').

/** @typedef {'type' | 'costCenter' | 'category'} ApprovalDimension */
/** @typedef {{ name: string, description?: string, avatar?: any, [extra: string]: unknown }} Approver */

/** @typedef {{ key?: string, title?: string | null, approvers?: string | Partial<Approver> | Array<string | Partial<Approver>> | null, mode?: 'all' | 'any', [extra: string]: unknown }} ApprovalStepInput */
/** @typedef {{ key?: string, from?: number | string | null, to?: number | string | null, steps?: ApprovalStepInput[] | null, [extra: string]: unknown }} ApprovalBandInput */
/** @typedef {{ key?: string, label?: string, match?: Partial<Record<ApprovalDimension, string | number | Array<string | number> | null>>, bands?: ApprovalBandInput[] | null, [extra: string]: unknown }} ApprovalRuleInput */
/** @typedef {{ rules?: ApprovalRuleInput[] | null, [extra: string]: unknown }} ApprovalMatrixInput The matrix value as stored (JSON). */

/** @typedef {{ key: string, title: string, approvers: Approver[], mode: 'all' | 'any', [extra: string]: unknown }} ApprovalStep */
/** @typedef {{ key: string, from: number | null, to: number | null, steps: ApprovalStep[], [extra: string]: unknown }} ApprovalBand */
/** @typedef {{ key: string, label?: string, match: Partial<Record<ApprovalDimension, string[]>>, bands: ApprovalBand[], [extra: string]: unknown }} ApprovalRule */
/** @typedef {{ rules: ApprovalRule[], [extra: string]: unknown }} ApprovalMatrix Normalized: every part has its key and defaults. */

/**
 * @typedef {object} ApprovalBandIssue
 * @property {string} key The band's key.
 * @property {'from' | 'to' | 'steps'} field
 * @property {'from-missing' | 'range' | 'open-middle' | 'gap' | 'overlap' | 'step-empty' | 'start' | 'end' | 'no-steps'} code
 * @property {'error' | 'warning'} level
 * @property {{ from?: number, to?: number, index?: number }} [params]
 */

/**
 * @typedef {object} ApprovalMatrixIssue
 * @property {string} ruleKey
 * @property {string | null} key The band's key; null for a rule issue.
 * @property {'from' | 'to' | 'steps' | null} field
 * @property {ApprovalBandIssue['code'] | 'no-bands' | 'duplicate'} code
 * @property {'error' | 'warning'} level
 * @property {{ from?: number, to?: number, index?: number }} [params]
 */

/** @typedef {{ amount?: number | string | null } & Partial<Record<ApprovalDimension, string | number | null>>} ApprovalDocument */

/** @typedef {{ rule: ApprovalRule, band: ApprovalBand | null, bandIndex: number }} ApprovalMatch */

/**
 * One approval level, in the shape ApprovalFlow `items` expects.
 * @typedef {object} ApprovalLevel
 * @property {string} key
 * @property {string} title
 * @property {Approver} approver
 * @property {number} step 1-based step number.
 * @property {'all' | 'any'} mode
 * @property {boolean} [parallel]
 * @property {Approver[]} [candidates] For an 'any' step: everyone who may approve.
 */

/**
 * The document fields a rule can be limited to.
 * @type {ApprovalDimension[]}
 */
export const DIMENSIONS = ['type', 'costCenter', 'category'];

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

const list = (v) => (v === null || v === undefined || v === '' ? [] : (Array.isArray(v) ? v : [v]).filter((x) => x !== null && x !== undefined && x !== ''));

const approverOf = (a) => (typeof a === 'string' ? { name: a } : a && typeof a === 'object' ? { ...a, name: String(a.name ?? '') } : null);

let seq = 0;
/**
 * A key for a new rule, band or step that stays unique within the page session.
 * @type {(prefix?: string) => string}
 */
export const newKey = (prefix = 'k') => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** One step: title (role), approvers as objects, mode 'all' | 'any'. Missing keys come from the position.
 * @param {ApprovalStepInput | null | undefined} step
 * @param {string} key
 * @returns {ApprovalStep}
 */
export function normalizeStep(step, key) {
  const s = step ?? {};
  return {
    ...s,
    key: s.key ?? key,
    title: s.title == null ? '' : String(s.title),
    approvers: list(s.approvers).map(approverOf).filter((a) => a && a.name),
    mode: s.mode === 'any' ? 'any' : 'all',
  };
}

/**
 * One band: numeric from / to (to null = no limit), normalized steps.
 * @param {ApprovalBandInput | null | undefined} band
 * @param {string} key
 * @param {number} [index]
 * @returns {ApprovalBand}
 */
export function normalizeBand(band, key, index = 0) {
  const b = band ?? {};
  const k = b.key ?? key;
  const from = num(b.from);
  return {
    ...b,
    key: k,
    from: from ?? (index === 0 ? 0 : null),
    to: num(b.to),
    steps: list(b.steps).map((s, i) => normalizeStep(s, `${k}-s${i}`)),
  };
}

/** Fills in keys and defaults so every part has the same shape. Keys are stable for the same input.
 * @param {ApprovalMatrixInput | null | undefined} value
 * @returns {ApprovalMatrix}
 */
export function normalizeMatrix(value) {
  const rules = list(value?.rules).map((r, i) => {
    const k = r.key ?? `r${i}`;
    const match = {};
    for (const d of DIMENSIONS) {
      const v = list(r.match?.[d]).map(String);
      if (v.length) match[d] = v;
    }
    return { ...r, key: k, match, bands: list(r.bands).map((b, j) => normalizeBand(b, `${k}-b${j}`, j)) };
  });
  return { ...(value ?? {}), rules };
}

/**
 * Problems in one rule's bands, in band order:
 *   errors:   'from-missing', 'range' (to not above from), 'open-middle' (no upper limit before the last band),
 *             'gap' / 'overlap' with the band before (params { from, to }: the amounts affected),
 *             'step-empty' (a step without title or approver; params { index })
 *   warnings: 'start' (amounts below the first band have no rule), 'end' (amounts above the last band
 *             have no rule; params { to }), 'no-steps' (the band needs no approval)
 * Each issue: { key: band key, field: 'from' | 'to' | 'steps', code, level: 'error' | 'warning', params? }.
 * @param {ApprovalBandInput[] | null | undefined} bands
 * @returns {ApprovalBandIssue[]}
 */
export function validateBands(bands) {
  const rows = list(bands).map((b, i) => normalizeBand(b, `b${i}`, i));
  const issues = [];
  const add = (b, field, code, level, params) => issues.push({ key: b.key, field, code, level, ...(params ? { params } : {}) });
  rows.forEach((b, i) => {
    const prev = rows[i - 1];
    const last = i === rows.length - 1;
    if (b.from === null) add(b, 'from', 'from-missing', 'error');
    else if (i === 0 && b.from > 0) add(b, 'from', 'start', 'warning', { from: 0, to: b.from });
    if (b.from !== null && b.to !== null && b.to <= b.from) add(b, 'to', 'range', 'error');
    if (b.to === null && !last) add(b, 'to', 'open-middle', 'error');
    if (prev && b.from !== null) {
      if (prev.to === null) {
        // already reported as open-middle on the band before
      } else if (b.from > prev.to) add(b, 'from', 'gap', 'error', { from: prev.to, to: b.from });
      else if (b.from < prev.to) add(b, 'from', 'overlap', 'error', { from: b.from, to: prev.to });
    }
    if (last && b.to !== null) add(b, 'to', 'end', 'warning', { to: b.to });
    if (!b.steps.length) add(b, 'steps', 'no-steps', 'warning');
    b.steps.forEach((s, k) => {
      if (!s.title.trim() && !s.approvers.length) add(b, 'steps', 'step-empty', 'error', { index: k });
    });
  });
  return issues;
}

const sameMatch = (a, b) => DIMENSIONS.every((d) => (a[d] ?? []).slice().sort().join('\u0000') === (b[d] ?? []).slice().sort().join('\u0000'));

/**
 * Problems in the whole matrix: every band issue (with its ruleKey), plus per rule
 * 'no-bands' (error) and 'duplicate' (warning: an earlier rule has the same conditions, so this one is never used).
 * @param {ApprovalMatrixInput | null | undefined} value
 * @returns {ApprovalMatrixIssue[]}
 */
export function validateApprovalMatrix(value) {
  const { rules } = normalizeMatrix(value);
  const issues = [];
  rules.forEach((r, i) => {
    if (!r.bands.length) issues.push({ ruleKey: r.key, key: null, field: null, code: 'no-bands', level: 'error' });
    if (rules.slice(0, i).some((o) => sameMatch(o.match, r.match))) issues.push({ ruleKey: r.key, key: null, field: null, code: 'duplicate', level: 'warning' });
    for (const issue of validateBands(r.bands)) issues.push({ ruleKey: r.key, ...issue });
  });
  return issues;
}

/** True when the band holds the amount: above from, up to and including to (the first band includes from).
 * @param {{ from: number | null, to: number | null }} band
 * @param {number} amount
 * @param {boolean} [first]
 * @returns {boolean}
 */
export function bandHolds(band, amount, first = false) {
  if (band.from === null) return false;
  const above = first ? amount >= band.from : amount > band.from;
  return above && (band.to === null || amount <= band.to);
}

/**
 * The rule and band for a document { type, amount, costCenter, category }. Among the rules whose
 * conditions all fit, the most specific one (most conditions) wins; on a tie the first one.
 * Returns { rule, band, bandIndex } (band null when no band holds the amount) or null without a rule.
 * @param {ApprovalMatrixInput | null | undefined} value
 * @param {ApprovalDocument} [doc]
 * @returns {ApprovalMatch | null}
 */
export function matchApprovalMatrix(value, doc = {}) {
  const { rules } = normalizeMatrix(value);
  let best = null;
  let bestScore = -1;
  for (const r of rules) {
    const dims = DIMENSIONS.filter((d) => r.match[d]?.length);
    if (!dims.every((d) => doc[d] !== undefined && doc[d] !== null && r.match[d].includes(String(doc[d])))) continue;
    if (dims.length > bestScore) {
      best = r;
      bestScore = dims.length;
    }
  }
  if (!best) return null;
  const amount = num(doc.amount);
  const bandIndex = amount === null ? -1 : best.bands.findIndex((b, i) => bandHolds(b, amount, i === 0));
  return { rule: best, band: bandIndex < 0 ? null : best.bands[bandIndex], bandIndex };
}

/**
 * The approval levels for a document, in the shape ApprovalFlow `items` expects:
 * { key, title, approver: { name, description?, avatar? }, step, mode, parallel? , candidates? }.
 * A step with several approvers that must all approve gives one level per approver (parallel: true);
 * an 'any' step gives one level whose name joins the candidates (options.anyJoin, default ' / ').
 * A step without named approvers uses its title as the approver name. Empty array without a match.
 * @param {ApprovalMatrixInput | null | undefined} value
 * @param {ApprovalDocument} [doc]
 * @param {{ anyJoin?: string }} [options]
 * @returns {ApprovalLevel[]}
 */
export function resolveApprovalMatrix(value, doc = {}, { anyJoin = ' / ' } = {}) {
  const hit = matchApprovalMatrix(value, doc);
  if (!hit?.band) return [];
  const items = [];
  hit.band.steps.forEach((s, i) => {
    const step = i + 1;
    const people = s.approvers.length ? s.approvers : [{ name: s.title }];
    if (s.mode === 'any' && people.length > 1) {
      items.push({ key: s.key, title: s.title, approver: { name: people.map((p) => p.name).join(anyJoin) }, step, mode: 'any', candidates: people });
    } else {
      people.forEach((p, k) =>
        items.push({
          key: people.length > 1 ? `${s.key}-${k}` : s.key,
          title: s.title,
          approver: { ...p },
          step,
          mode: s.mode,
          ...(people.length > 1 ? { parallel: true } : {}),
        })
      );
    }
  });
  return items;
}

// ---- editing helpers (immutable) ----

/**
 * Moves item `from` to index `to` (clamped); returns a new array.
 * @template T
 * @param {T[]} arr
 * @param {number} from
 * @param {number} to
 * @returns {T[]}
 */
export function move(arr, from, to) {
  const next = arr.slice();
  if (from < 0 || from >= next.length) return next;
  const t = Math.max(0, Math.min(next.length - 1, to));
  const [it] = next.splice(from, 1);
  next.splice(t, 0, it);
  return next;
}

/**
 * A new band after the last one, open-ended: from = the last band's upper limit. A last band without
 * a limit gets one first: 10x its from, or `firstLimit` when it starts at 0.
 * @param {ApprovalBand[]} bands
 * @param {{ firstLimit?: number }} [options]
 * @returns {ApprovalBand[]}
 */
export function appendBand(bands, { firstLimit = 1_000_000 } = {}) {
  const rows = bands.slice();
  const last = rows.at(-1);
  let from = 0;
  if (last) {
    if (last.to === null) {
      const to = last.from > 0 ? last.from * 10 : firstLimit;
      rows[rows.length - 1] = { ...last, to };
      from = to;
    } else from = last.to;
  }
  rows.push({ key: newKey('band'), from, to: null, steps: [] });
  return rows;
}
