/*
 * Logic of ImportWizard, kept free of React so tests/importWizard.test.js can run it:
 * header row detection, automatic column mapping, row building and checking, the template sheet.
 */
import { ID_NUMBERS, isBlankRow, parseCell, validateCell } from '../EditableGrid/editableGridUtils.js';

/** Header text reduced for matching: lower case, accents and punctuation dropped ("No. Vendor" -> "novendor"). */
export const normalizeHeader = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Index of the header row: the first row with at least `min` filled cells (default: the most filled of the first 10). */
export function findHeaderRow(rows) {
  const filled = (r) => (r ?? []).filter((v) => v !== null && v !== undefined && String(v).trim() !== '').length;
  const top = rows.slice(0, 10).map(filled);
  const best = Math.max(0, ...top);
  if (!best) return 0;
  // the first row that is at least half as full as the fullest one (titles above a table are skipped)
  return top.findIndex((n) => n >= Math.max(1, Math.ceil(best / 2)));
}

/**
 * Field -> column index, matching headers to field titles, keys and synonyms. Exact (normalized) matches
 * first, then a header that contains the name (or the other way round, for names of 3+ characters).
 * A column is used for one field only.
 * @returns {Record<string, number|null>}
 */
export function autoMap(headers, fields) {
  const names = fields.map((f) => [f.key, f.title, ...(f.synonyms ?? [])].map(normalizeHeader).filter(Boolean));
  const norm = headers.map(normalizeHeader);
  const used = new Set();
  const mapping = Object.fromEntries(fields.map((f) => [f.key, null]));
  const pass = (test) =>
    fields.forEach((f, fi) => {
      if (mapping[f.key] !== null) return;
      const idx = norm.findIndex((h, hi) => h && !used.has(hi) && names[fi].some((n) => test(h, n)));
      if (idx >= 0) {
        mapping[f.key] = idx;
        used.add(idx);
      }
    });
  pass((h, n) => h === n);
  pass((h, n) => n.length >= 3 && (h.includes(n) || (h.length >= 3 && n.includes(h))));
  return mapping;
}

/**
 * Rows of objects from data rows (arrays) and a mapping. Values are read per field type like EditableGrid
 * (numbers in either style, dates, select labels); blank rows are dropped.
 * Each row gets `__row` (its row number in the file) as key.
 */
export function buildRows(dataRows, mapping, fields, { firstRowNumber = 2, numbers = ID_NUMBERS } = {}) {
  const out = [];
  dataRows.forEach((cells, i) => {
    const row = { __row: firstRowNumber + i };
    for (const f of fields) {
      const idx = mapping[f.key];
      const raw = idx === null || idx === undefined ? null : (cells?.[idx] ?? null);
      row[f.key] = raw instanceof Date || typeof raw === 'number' ? parseCell(f, raw, numbers).value : parseCell(f, raw === null ? '' : String(raw), numbers).value;
    }
    if (!isBlankRow(row, fields)) out.push(row);
  });
  return out;
}

/** Values that appear more than once in a field (compared case-insensitively, trimmed). */
export function duplicatesOf(rows, key) {
  const seen = new Map();
  for (const r of rows) {
    const v = r[key];
    if (v === null || v === undefined || v === '') continue;
    const k = String(v).trim().toLowerCase();
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}

/**
 * Fields as EditableGrid columns, with unique fields checked for duplicates within the file.
 * @param {(value) => string} duplicateMessage
 */
export function gridColumns(fields, rows, duplicateMessage) {
  return fields.map((f) => {
    if (!f.unique) return f;
    const dups = duplicatesOf(rows, f.key);
    return {
      ...f,
      validate: (v, row) => {
        if (v !== null && v !== undefined && dups.has(String(v).trim().toLowerCase())) return duplicateMessage(v);
        return f.validate?.(v, row) ?? null;
      },
    };
  });
}

/** Problems per row: Map row index -> [{ key, problem }]. */
export function rowProblems(rows, columns) {
  const out = new Map();
  rows.forEach((row, i) => {
    const list = [];
    for (const c of columns) {
      const problem = validateCell(c, row[c.key], row);
      if (problem) list.push({ key: c.key, problem });
    }
    if (list.length) out.set(i, list);
  });
  return out;
}

/** The import template: a header row of field titles (required ones marked *) and optional sample rows. */
export function templateSheet(fields, sampleRows = [], name = 'Template') {
  return {
    name,
    header: true,
    columns: fields.map((f) => ({ width: Math.max(12, String(f.title ?? f.key).length + 6), numFmt: f.type === 'currency' ? '#,##0' : undefined })),
    rows: [
      fields.map((f) => `${f.title ?? f.key}${f.required ? ' *' : ''}`),
      ...sampleRows.map((r) => fields.map((f) => (f.type === 'date' && typeof r[f.key] === 'string' ? new Date(`${r[f.key]}T00:00:00`) : (r[f.key] ?? null)))),
    ],
  };
}

/** Text of a file whose encoding is not known: UTF-8, or Windows-1252 when that is not valid UTF-8. */
export function decodeText(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
