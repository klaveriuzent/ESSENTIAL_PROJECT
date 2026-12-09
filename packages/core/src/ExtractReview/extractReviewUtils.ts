/*
 * Review state for ExtractReview, kept free of React so tests/core/extractReview.test.js can run it.
 * A decision per field key: { status: 'pending' | 'accepted' | 'edited' | 'rejected', value? }.
 */

/** Review status of one field. */
export type ReviewStatus = 'pending' | 'accepted' | 'edited' | 'rejected';

/** The decision made on one field; `value` is the corrected value of an edited field. */
export interface FieldDecision {
  status: ReviewStatus;
  value?: unknown;
}

/** Decisions per field key. */
export type FieldDecisions = Record<string, FieldDecision>;

/** The fields of an extracted field read here; other fields pass through untouched. */
export interface ExtractedField {
  key: string;
  value?: unknown;
  confidence?: number | null;
}

/** 'high' | 'medium' | 'low' for a confidence between 0 and 1. */
export function confidenceLevel(
  confidence: number | null | undefined,
  { high = 0.85, low = 0.6 }: { high?: number; low?: number } = {},
): 'high' | 'medium' | 'low' {
  if (confidence == null || Number.isNaN(confidence)) return 'low';
  if (confidence >= high) return 'high';
  if (confidence >= low) return 'medium';
  return 'low';
}

/** The decision of a field, pending when none was made. */
export const decisionOf = (decisions: FieldDecisions | null | undefined, key: string): FieldDecision => decisions?.[key] ?? { status: 'pending' };

/** Accepts every pending field at or above the threshold; decisions already made are kept. */
export function acceptAbove(fields: ExtractedField[], decisions: FieldDecisions = {}, threshold = 0.85): FieldDecisions {
  const next: FieldDecisions = { ...decisions };
  for (const f of fields) {
    if (decisionOf(decisions, f.key).status === 'pending' && (f.confidence ?? 0) >= threshold) next[f.key] = { status: 'accepted' };
  }
  return next;
}

/** How many fields wait at or above the threshold (for the "accept all" button). */
export const pendingAbove = (fields: ExtractedField[], decisions: FieldDecisions | null | undefined, threshold = 0.85): number =>
  fields.filter((f) => decisionOf(decisions, f.key).status === 'pending' && (f.confidence ?? 0) >= threshold).length;

/** Counts per status, plus total and reviewed (everything not pending). */
export function countDecisions(
  fields: ExtractedField[],
  decisions: FieldDecisions = {},
): Record<ReviewStatus | 'total' | 'reviewed', number> {
  const out: Record<ReviewStatus | 'total', number> & { reviewed?: number } = { total: fields.length, pending: 0, accepted: 0, edited: 0, rejected: 0 };
  for (const f of fields) out[decisionOf(decisions, f.key).status] += 1;
  out.reviewed = out.total - out.pending;
  return out as Record<ReviewStatus | 'total' | 'reviewed', number>;
}

/** The values to use: accepted fields keep the extracted value, edited ones the corrected value. */
export function resultValues(fields: ExtractedField[], decisions: FieldDecisions = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const d = decisionOf(decisions, f.key);
    if (d.status === 'accepted') out[f.key] = f.value;
    else if (d.status === 'edited') out[f.key] = d.value;
  }
  return out;
}

const clamp = (n: unknown): number => Math.min(100, Math.max(0, Number(n) || 0));

/** CSS position of a source box given in percent of the page: { left, top, width, height }. */
export function boxStyle(
  bbox: { x?: number; y?: number; w?: number; h?: number } | null | undefined,
): { left: string; top: string; width: string; height: string } | null {
  if (!bbox) return null;
  const left = clamp(bbox.x);
  const top = clamp(bbox.y);
  return { left: `${left}%`, top: `${top}%`, width: `${Math.min(clamp(bbox.w), 100 - left)}%`, height: `${Math.min(clamp(bbox.h), 100 - top)}%` };
}

/** Text typed in an edit box turned back into the field's type (numbers accept 1.250.000 / 1,250,000). */
export function parseEdited(text: unknown, type?: string): string | number {
  const t = String(text ?? '').trim();
  if (type === 'number' || type === 'money') {
    const digits = t.replace(/[^\d,.-]/g, '');
    const normalized = /,\d{1,2}$/.test(digits) ? digits.replace(/\./g, '').replace(',', '.') : digits.replace(/[.,](?=\d{3}(\D|$))/g, '');
    const n = Number(normalized);
    return Number.isFinite(n) && normalized !== '' ? n : t;
  }
  return t;
}
