/*
 * Review state for ExtractReview, kept free of React so tests/extractReview.test.js can run it.
 * A decision per field key: { status: 'pending' | 'accepted' | 'edited' | 'rejected', value? }.
 */

/** 'high' | 'medium' | 'low' for a confidence between 0 and 1. */
export function confidenceLevel(confidence, { high = 0.85, low = 0.6 } = {}) {
  if (confidence == null || Number.isNaN(confidence)) return 'low';
  if (confidence >= high) return 'high';
  if (confidence >= low) return 'medium';
  return 'low';
}

/** The decision of a field, pending when none was made. */
export const decisionOf = (decisions, key) => decisions?.[key] ?? { status: 'pending' };

/** Accepts every pending field at or above the threshold; decisions already made are kept. */
export function acceptAbove(fields, decisions = {}, threshold = 0.85) {
  const next = { ...decisions };
  for (const f of fields) {
    if (decisionOf(decisions, f.key).status === 'pending' && (f.confidence ?? 0) >= threshold) next[f.key] = { status: 'accepted' };
  }
  return next;
}

/** How many fields wait at or above the threshold (for the "accept all" button). */
export const pendingAbove = (fields, decisions, threshold = 0.85) =>
  fields.filter((f) => decisionOf(decisions, f.key).status === 'pending' && (f.confidence ?? 0) >= threshold).length;

/** Counts per status, plus total and reviewed (everything not pending). */
export function countDecisions(fields, decisions = {}) {
  const out = { total: fields.length, pending: 0, accepted: 0, edited: 0, rejected: 0 };
  for (const f of fields) out[decisionOf(decisions, f.key).status] += 1;
  out.reviewed = out.total - out.pending;
  return out;
}

/** The values to use: accepted fields keep the extracted value, edited ones the corrected value. */
export function resultValues(fields, decisions = {}) {
  const out = {};
  for (const f of fields) {
    const d = decisionOf(decisions, f.key);
    if (d.status === 'accepted') out[f.key] = f.value;
    else if (d.status === 'edited') out[f.key] = d.value;
  }
  return out;
}

const clamp = (n) => Math.min(100, Math.max(0, Number(n) || 0));

/** CSS position of a source box given in percent of the page: { left, top, width, height }. */
export function boxStyle(bbox) {
  if (!bbox) return null;
  const left = clamp(bbox.x);
  const top = clamp(bbox.y);
  return { left: `${left}%`, top: `${top}%`, width: `${Math.min(clamp(bbox.w), 100 - left)}%`, height: `${Math.min(clamp(bbox.h), 100 - top)}%` };
}

/** Text typed in an edit box turned back into the field's type (numbers accept 1.250.000 / 1,250,000). */
export function parseEdited(text, type) {
  const t = String(text ?? '').trim();
  if (type === 'number' || type === 'money') {
    const digits = t.replace(/[^\d,.-]/g, '');
    const normalized = /,\d{1,2}$/.test(digits) ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/[.,](?=\d{3}(\D|$))/g, '');
    const n = Number(normalized);
    return Number.isFinite(n) && normalized !== '' ? n : t;
  }
  return t;
}
