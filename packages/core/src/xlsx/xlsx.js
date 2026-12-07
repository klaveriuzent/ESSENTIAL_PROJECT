/*
 * .xlsx write and read without dependencies (SpreadsheetML in a ZIP, see zip.js).
 *
 * Write: writeXlsx([{ name, rows, columns?, header?, freezeHeader? }]) -> Promise<Uint8Array>
 *   rows: arrays of cell values (string, number, boolean, Date, null); with `header` the first row is bold.
 *   columns: [{ width?, numFmt? }] per column, e.g. { width: 18, numFmt: '#,##0' }.
 * Read: readXlsx(bytes, { sheet? }) -> Promise<{ sheetNames, sheet, rows }>
 *   rows: arrays of values; numbers stay numbers, cells formatted as dates become Date objects.
 */
import { unzip, utf8, zip } from './zip.js';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

/** @typedef {string | number | boolean | Date | null | undefined} CellValue */

/**
 * One sheet to write.
 * @typedef {object} XlsxSheet
 * @property {string} [name]
 * @property {CellValue[][]} rows Arrays of cell values.
 * @property {Array<{ width?: number, numFmt?: string } | null | undefined>} [columns] Per column, e.g. { width: 18, numFmt: '#,##0' }.
 * @property {boolean} [header] The first row is bold.
 * @property {boolean} [freezeHeader] The first row stays visible while scrolling.
 */

/**
 * Text safe inside XML: escaped, without the control characters XML 1.0 forbids.
 * @type {(s: unknown) => string}
 */
export const escapeXml = (s) =>
  String(s)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '')
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Column letters of a 0-based index: 0 -> A, 25 -> Z, 26 -> AA.
 * @param {number} i
 * @returns {string}
 */
export function colName(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/**
 * 0-based column index of a cell reference ("C7" -> 2).
 * @param {string} ref
 * @returns {number}
 */
export function colIndex(ref) {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? 'A';
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

const EPOCH = Date.UTC(1899, 11, 30);
/**
 * Spreadsheet date serial of a Date, from its local date and time (what the user sees).
 * @type {(d: Date) => number}
 */
export const toSerial = (d) =>
  (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()) - EPOCH) / 86400000;
/**
 * Local Date of a spreadsheet date serial.
 * @param {number} serial
 * @returns {Date}
 */
export function fromSerial(serial) {
  const utc = new Date(EPOCH + Math.round(serial * 86400000));
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds());
}

const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
/**
 * Whether a number format code shows a date or time (ignores quoted text and [colors]).
 * @type {(code: unknown) => boolean}
 */
export const isDateFormat = (code) => /[dmyhs]/i.test(String(code).replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));

/**
 * The .xlsx file of one or more sheets.
 * @param {XlsxSheet[]} sheets
 * @param {{ compress?: boolean }} [options]
 * @returns {Promise<Uint8Array>}
 */
export async function writeXlsx(sheets, options = {}) {
  const strings = [];
  const stringIndex = new Map();
  const sst = (s) => {
    let i = stringIndex.get(s);
    if (i === undefined) {
      i = strings.length;
      strings.push(s);
      stringIndex.set(s, i);
    }
    return i;
  };

  // styles: 0 normal, 1 bold header, 2 date; then one per custom number format (and its bold twin)
  const fmtIds = new Map(); // format code -> numFmtId (164+)
  const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>', '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'];
  const xfFor = new Map(); // numFmtId -> xf index
  const styleOf = (code) => {
    if (!fmtIds.has(code)) fmtIds.set(code, 164 + fmtIds.size);
    const id = fmtIds.get(code);
    if (!xfFor.has(id)) {
      xfFor.set(id, xfs.length);
      xfs.push(`<xf numFmtId="${id}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`);
    }
    return xfFor.get(id);
  };
  const dateStyle = styleOf('yyyy-mm-dd');

  const used = sheets.map((sheet, si) => {
    const name = String(sheet.name ?? `Sheet${si + 1}`)
      .replace(/[[\]:*?/\\]/g, ' ')
      .slice(0, 31);
    const colStyles = (sheet.columns ?? []).map((c) => (c?.numFmt ? styleOf(c.numFmt) : 0));
    const rowsXml = [];
    sheet.rows.forEach((row, ri) => {
      const bold = sheet.header && ri === 0;
      const cells = [];
      row.forEach((v, ci) => {
        if (v === null || v === undefined || v === '') return;
        const ref = `${colName(ci)}${ri + 1}`;
        if (typeof v === 'number' && Number.isFinite(v)) {
          const s = bold ? 1 : colStyles[ci] || 0;
          cells.push(`<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${v}</v></c>`);
        } else if (typeof v === 'boolean') {
          cells.push(`<c r="${ref}" t="b"${bold ? ' s="1"' : ''}><v>${v ? 1 : 0}</v></c>`);
        } else if (v instanceof Date && !Number.isNaN(v.getTime())) {
          const s = colStyles[ci] || dateStyle;
          cells.push(`<c r="${ref}" s="${s}"><v>${toSerial(v)}</v></c>`);
        } else {
          cells.push(`<c r="${ref}" t="s"${bold ? ' s="1"' : ''}><v>${sst(String(v))}</v></c>`);
        }
      });
      rowsXml.push(`<row r="${ri + 1}">${cells.join('')}</row>`);
    });
    const width = Math.max(1, ...sheet.rows.map((r) => r.length));
    const cols = (sheet.columns ?? [])
      .map((c, i) => (c?.width ? `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>` : ''))
      .join('');
    const freeze =
      sheet.header && sheet.freezeHeader !== false
        ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
        : '';
    const xml =
      `${XML}<worksheet xmlns="${NS}" xmlns:r="${REL}">` +
      `<dimension ref="A1:${colName(width - 1)}${Math.max(1, sheet.rows.length)}"/>` +
      freeze +
      (cols ? `<cols>${cols}</cols>` : '') +
      `<sheetData>${rowsXml.join('')}</sheetData></worksheet>`;
    return { name, xml };
  });

  const numFmts = [...fmtIds].map(([code, id]) => `<numFmt numFmtId="${id}" formatCode="${escapeXml(code)}"/>`).join('');
  const styles =
    `${XML}<styleSheet xmlns="${NS}">` +
    (numFmts ? `<numFmts count="${fmtIds.size}">${numFmts}</numFmts>` : '') +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>` +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  const sharedStrings =
    `${XML}<sst xmlns="${NS}" count="${strings.length}" uniqueCount="${strings.length}">` +
    strings.map((s) => `<si><t xml:space="preserve">${escapeXml(s)}</t></si>`).join('') +
    '</sst>';

  const workbook =
    `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>` +
    used.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
    '</sheets></workbook>';
  const n = used.length;
  const workbookRels =
    `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    used.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
    `<Relationship Id="rId${n + 1}" Type="${REL}/styles" Target="styles.xml"/>` +
    `<Relationship Id="rId${n + 2}" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`;
  const contentTypes =
    `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    used.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
    '</Types>';
  const rootRels =
    `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;

  return zip(
    [
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rootRels },
      { name: 'xl/workbook.xml', data: workbook },
      { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
      { name: 'xl/styles.xml', data: styles },
      { name: 'xl/sharedStrings.xml', data: sharedStrings },
      ...used.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml })),
    ],
    options
  );
}

// ---------- reading ----------

const unescapeXml = (s) =>
  s
    .replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (m, e) => {
      const named = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e.toLowerCase()];
      if (named) return named;
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return String.fromCodePoint(code);
    })
    // _xHHHH_ escapes for characters XML cannot hold (e.g. carriage returns)
    .replace(/_x([0-9A-F]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

const attrs = (s) => {
  const out = {};
  for (const [, k, v] of s.matchAll(/([\w:]+)="([^"]*)"/g)) out[k.replace(/^.*:/, '')] = unescapeXml(v);
  return out;
};

/** Text of every <t> in an element (rich-text runs joined), phonetic hints left out. */
const textOf = (xml) => [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g)].map((m) => unescapeXml(m[1] ?? '')).join('');

/**
 * Rows of one sheet of an .xlsx file.
 * @param {ArrayBuffer|Uint8Array} input
 * @param {{ sheet?: string|number }} [options]  sheet name or 0-based index (default the first)
 * @returns {Promise<{ sheetNames: string[], sheet: string, rows: Array<Array<string | number | boolean | Date | null>> }>}
 */
export async function readXlsx(input, { sheet } = {}) {
  const files = await unzip(input);
  const text = (name) => (files.has(name) ? utf8(files.get(name)) : '');

  const workbook = text('xl/workbook.xml');
  const sheets = [...workbook.matchAll(/<sheet\b([^>]*?)\/?>/g)].map((m) => attrs(m[1]));
  const rels = Object.fromEntries([...text('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b([^>]*?)\/?>/g)].map((m) => attrs(m[1])).map((r) => [r.Id, r.Target]));
  if (!sheets.length) throw new Error('No sheets in this workbook');

  const pick = typeof sheet === 'number' ? sheets[sheet] : sheet !== undefined ? sheets.find((s) => s.name === sheet) : sheets[0];
  if (!pick) throw new Error(`Sheet "${sheet}" not found`);
  let target = rels[pick.id] ?? 'worksheets/sheet1.xml';
  target = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;

  const shared = [...text('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));

  // styles whose number format shows a date
  const stylesXml = text('xl/styles.xml');
  const custom = Object.fromEntries([...stylesXml.matchAll(/<numFmt\b([^>]*?)\/?>/g)].map((m) => attrs(m[1])).map((a) => [Number(a.numFmtId), a.formatCode]));
  const cellXfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(stylesXml)?.[1] ?? '';
  const dateStyles = [...cellXfs.matchAll(/<xf\b([^>]*?)(?:\/>|>)/g)].map((m) => {
    const id = Number(attrs(m[1]).numFmtId ?? 0);
    return BUILTIN_DATE_FORMATS.has(id) || (custom[id] !== undefined && isDateFormat(custom[id]));
  });

  const rows = [];
  const sheetXml = text(target);
  for (const rm of sheetXml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const r = Number(attrs(rm[1]).r ?? rows.length + 1) - 1;
    const row = [];
    let next = 0;
    for (const cm of (rm[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = attrs(cm[1]);
      const ci = a.r ? colIndex(a.r) : next;
      next = ci + 1;
      const body = cm[2] ?? '';
      const raw = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let value = null;
      if (a.t === 's') value = shared[Number(raw)] ?? '';
      else if (a.t === 'inlineStr') value = textOf(body);
      else if (a.t === 'str') value = raw === undefined ? '' : unescapeXml(raw);
      else if (a.t === 'b') value = raw === '1';
      else if (a.t === 'e') value = raw === undefined ? null : `#${unescapeXml(raw).replace(/^#/, '')}`;
      else if (raw !== undefined) {
        const n = Number(raw);
        value = dateStyles[Number(a.s ?? 0)] ? fromSerial(n) : n;
      }
      row[ci] = value;
    }
    for (let i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = null;
    rows[r] = row;
  }
  for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
  return { sheetNames: sheets.map((s) => s.name), sheet: pick.name, rows };
}

/**
 * Rows of a CSV text. The separator is guessed from the first line (comma, semicolon or tab)
 * unless given; quoted fields may hold separators, quotes ("") and line breaks; a BOM is dropped.
 * @param {string} text
 * @param {{ separator?: string }} [options]
 * @returns {string[][]}
 */
export function readCsv(text, { separator } = {}) {
  const s = String(text).replace(/^﻿/, '');
  const firstLine = s.slice(0, s.search(/\r?\n|$/));
  const sep =
    separator ??
    [',', ';', '\t']
      .map((c) => [c, firstLine.replace(/"[^"]*"/g, '').split(c).length])
      .sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === sep) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Saves bytes as a file download in the browser.
 * @param {Uint8Array | ArrayBuffer | Blob | string} bytes e.g. the Uint8Array from writeXlsx.
 * @param {string} filename
 * @param {string} [type] MIME type (default .xlsx).
 * @returns {void}
 */
export function downloadBytes(bytes, filename, type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
