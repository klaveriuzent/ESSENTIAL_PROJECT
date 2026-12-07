/*
 * Rule-based reading of a natural-language search ("PO di atas 100 juta bulan ini status menunggu")
 * into FilterBar filters ({ field, op, value }). Indonesian and English. Pure functions, no React,
 * so tests/smartFilter.test.js can run them. Apps can plug in their own parser (e.g. a language
 * model behind their API) through SmartFilter's `parse` prop; this one needs no network.
 */

/** @typedef {import('../FilterBar/filters.js').Filter} Filter */

/**
 * A FilterBar field that the parser can recognize: its name and option labels, plus `synonyms`.
 * One field per type may set `smartDefault` to receive values that name no field.
 * @typedef {import('../FilterBar/filters.js').FilterField & {
 *   synonyms?: string[],
 *   smartDefault?: boolean,
 *   options?: Array<{ value: any, label?: any, synonyms?: string[] }>
 * }} SmartFilterField
 */

/** @typedef {{ text: string, filter?: number }} SmartFilterPart A piece of the input; `filter` is the index of the filter it became. */

/**
 * @typedef {object} ParsedQuery
 * @property {Filter[]} filters Ready for FilterBar / applyFilters.
 * @property {string} search The words that matched nothing, for the plain text search.
 * @property {SmartFilterPart[]} parts The input split into recognized and plain pieces, in order.
 */

const pad = (n) => String(n).padStart(2, '0');
/** @type {(d: Date) => string} */
export const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const MONTHS = [
  ['januari', 'january', 'jan'],
  ['februari', 'february', 'feb', 'pebruari'],
  ['maret', 'march', 'mar'],
  ['april', 'apr'],
  ['mei', 'may'],
  ['juni', 'june', 'jun'],
  ['juli', 'july', 'jul'],
  ['agustus', 'august', 'agu', 'agt', 'aug'],
  ['september', 'sep', 'sept'],
  ['oktober', 'october', 'okt', 'oct'],
  ['november', 'nov', 'nop'],
  ['desember', 'december', 'des', 'dec'],
];
const monthOf = (word) => MONTHS.findIndex((names) => names.includes(word));

/** Relative date phrases (longest first) -> [start, end] as Date objects for `now`. */
function relativeRanges(now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dow = (today.getDay() + 6) % 7; // Monday = 0
  const weekStart = addDays(today, -dow);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
  const year = today.getFullYear();
  const r = (a, b) => [a, b];
  return [
    [['7 hari terakhir', 'last 7 days', '7 hari lalu'], r(addDays(today, -6), today)],
    [['30 hari terakhir', 'last 30 days'], r(addDays(today, -29), today)],
    [['minggu ini', 'pekan ini', 'this week'], r(weekStart, addDays(weekStart, 6))],
    [['minggu lalu', 'pekan lalu', 'last week'], r(addDays(weekStart, -7), addDays(weekStart, -1))],
    [['bulan ini', 'this month'], r(monthStart, monthEnd)],
    [['bulan lalu', 'last month'], r(lastMonthStart, lastMonthEnd)],
    [['tahun ini', 'this year'], r(new Date(year, 0, 1), new Date(year, 11, 31))],
    [['tahun lalu', 'last year'], r(new Date(year - 1, 0, 1), new Date(year - 1, 11, 31))],
    [['hari ini', 'today'], r(today, today)],
    [['kemarin', 'yesterday'], r(addDays(today, -1), addDays(today, -1))],
    [['besok', 'tomorrow'], r(addDays(today, 1), addDays(today, 1))],
  ];
}

// common status words in both languages; an option matches when its label or value is in the same group
const STATUS_GROUPS = [
  ['pending', 'menunggu', 'waiting', 'awaiting', 'tertunda', 'on hold', 'menunggu approval', 'in review', 'review'],
  ['approved', 'disetujui', 'setuju', 'approve', 'diterima', 'accepted'],
  ['rejected', 'ditolak', 'tolak', 'reject', 'declined'],
  ['draft', 'draf', 'konsep'],
  ['cancelled', 'canceled', 'batal', 'dibatalkan'],
  ['done', 'selesai', 'completed', 'complete', 'closed', 'ditutup', 'finished'],
  ['open', 'terbuka', 'aktif', 'active'],
  ['paid', 'lunas', 'dibayar', 'sudah dibayar'],
  ['unpaid', 'belum dibayar', 'belum lunas', 'outstanding'],
  ['overdue', 'terlambat', 'telat', 'lewat jatuh tempo', 'late'],
  ['sent', 'terkirim', 'dikirim', 'shipped'],
  ['received', 'diterima gudang', 'received'],
];

// field words that apps often use without listing them as synonyms
const FIELD_HINTS = [
  [/amount|total|value|price|nilai|harga|jumlah/i, ['nilai', 'jumlah', 'total', 'harga', 'amount', 'value', 'price']],
  [/qty|quantity|kuantitas/i, ['qty', 'kuantitas', 'quantity', 'jumlah barang']],
  [/date|tanggal|tgl/i, ['tanggal', 'tgl', 'date']],
  [/due|tempo/i, ['jatuh tempo', 'due', 'due date']],
  [/vendor|supplier|pemasok/i, ['vendor', 'pemasok', 'supplier']],
  [/status/i, ['status']],
];

const STOP_WORDS = new Set(
  'di yang dengan dan atau the a an of for with and or to untuk dari pada semua all show tampilkan cari carikan cariin find list daftar data yg dgn utk saja aja please tolong mana which that is are adalah ada'.split(' ')
);

const COMPARATORS = [
  [['lebih dari sama dengan', 'paling sedikit', 'minimal', 'minimum', 'min', 'at least', 'sekurangnya', '>='], 'gte'],
  [['kurang dari sama dengan', 'paling banyak', 'maksimal', 'maksimum', 'maks', 'max', 'at most', 'sebanyak-banyaknya', '<='], 'lte'],
  [['di atas', 'diatas', 'lebih dari', 'lebih besar dari', 'above', 'over', 'more than', 'greater than', '>'], 'gt'],
  [['di bawah', 'dibawah', 'kurang dari', 'lebih kecil dari', 'below', 'under', 'less than', '<'], 'lt'],
  [['sama dengan', 'tepat', 'persis', 'equals', 'equal to', 'exactly', '='], 'eq'],
  [['bukan', 'tidak sama dengan', 'not equal to', '!='], 'ne'],
];
const BETWEEN = ['antara', 'between', 'dari'];
const BETWEEN_JOIN = ['dan', 'and', 'sampai', 'hingga', 's/d', 'sd', 'to', '-', '–'];
const NEGATIONS = ['bukan', 'selain', 'kecuali', 'tanpa', 'not', 'except', 'excluding', 'without'];
const OR_WORDS = ['atau', 'or', 'dan', 'and', ','];
const DATE_BEFORE = ['sebelum', 'before', 'sampai', 'until'];
const DATE_AFTER = ['setelah', 'sesudah', 'sejak', 'after', 'since', 'mulai'];

const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .trim();

/** Splits text into tokens with their position, keeping symbols like >= and - as their own tokens. */
export function tokenize(text) {
  const out = [];
  // numbers may hold separators ("1,5M", "1,000,000"); other words stop at a comma
  const re = /[<>!]=?|=|–|(?:rp\.?|idr)?\d[\d.,]*\d[a-z]*(?![^\s<>!=–,;])|[^\s<>!=–,;]+|[,;]/gi;
  let m;
  while ((m = re.exec(text))) {
    let raw = m[0];
    // a trailing dot ends a sentence, unless it is part of a number like "100.000"
    let end = m.index + raw.length;
    if (/[.:]$/.test(raw) && raw.length > 1 && !/\d[.]\d/.test(raw)) {
      raw = raw.slice(0, -1);
      end -= 1;
    }
    out.push({ raw, word: norm(raw), start: m.index, end });
  }
  return out;
}

const SCALE = { rb: 1e3, ribu: 1e3, k: 1e3, jt: 1e6, juta: 1e6, mn: 1e6, million: 1e6, mio: 1e6, miliar: 1e9, milyar: 1e9, m_id: 1e9, bn: 1e9, b: 1e9, billion: 1e9, t: 1e12, triliun: 1e12, trillion: 1e12 };

/** "100.000", "1,5", "1.5", "2.500.000" -> number (Indonesian or English separators), or null. */
export function readNumber(s) {
  let t = String(s).replace(/^rp\.?/i, '').replace(/^idr/i, '').replace(/^\$/, '');
  if (!/^-?\d[\d.,]*$/.test(t)) return null;
  const dots = (t.match(/\./g) ?? []).length;
  const commas = (t.match(/,/g) ?? []).length;
  if (dots && commas) {
    // the last separator is the decimal one
    t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  } else if (dots > 1 || (dots === 1 && /\.\d{3}$/.test(t))) t = t.replace(/\./g, '');
  else if (commas > 1 || (commas === 1 && /,\d{3}$/.test(t))) t = t.replace(/,/g, '');
  else if (commas === 1) t = t.replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/**
 * A number at token i, with an optional scale word attached ("100jt") or next ("100 juta").
 * In Indonesian "M" is miliar (1e9); in English "m" is million. Returns { value, len } or null.
 */
export function numberAt(tokens, i, lang = 'id') {
  const t = tokens[i];
  if (!t) return null;
  const glued = t.word.match(/^(rp\.?|idr|\$)?(-?\d[\d.,]*)([a-z]+)?$/);
  if (!glued) return null;
  const base = readNumber(glued[2]);
  if (base === null) return null;
  const scaleOf = (w) => {
    if (w === 'm') return lang === 'id' ? 1e9 : 1e6;
    return SCALE[w] ?? null;
  };
  if (glued[3]) {
    const s = scaleOf(glued[3]);
    return s ? { value: base * s, len: 1 } : null;
  }
  const next = tokens[i + 1]?.word;
  const s = next ? scaleOf(next) : null;
  return s ? { value: base * s, len: 2 } : { value: base, len: 1 };
}

/** Whether tokens starting at i spell the phrase (already normalized, space separated). */
function phraseAt(tokens, i, phrase) {
  const words = phrase.split(' ');
  for (let k = 0; k < words.length; k++) if (tokens[i + k]?.word !== words[k]) return 0;
  return words.length;
}

/** Longest phrase of the list found at i: { len, phrase } or null. */
function longestAt(tokens, i, phrases) {
  let best = null;
  for (const p of phrases) {
    const len = phraseAt(tokens, i, norm(p));
    if (len && (!best || len > best.len)) best = { len, phrase: p };
  }
  return best;
}

const splitWords = (s) =>
  String(s)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ');

/** Phrases that name a field: its label, key, synonyms, and common hints. */
export function fieldNames(field) {
  const names = new Set([norm(field.label), norm(splitWords(field.key))]);
  for (const s of field.synonyms ?? []) names.add(norm(s));
  for (const [re, hints] of FIELD_HINTS) if (re.test(field.key) || re.test(field.label ?? '')) hints.forEach((h) => names.add(norm(h)));
  names.delete('');
  return [...names];
}

/** Phrases that name an option: label, value, synonyms, and the shared status words of its group. */
export function optionNames(option) {
  const names = new Set([norm(option.label), norm(option.value)]);
  for (const s of option.synonyms ?? []) names.add(norm(s));
  for (const group of STATUS_GROUPS) if (group.includes(norm(option.label)) || group.includes(norm(option.value))) group.forEach((g) => names.add(g));
  names.delete('');
  return [...names];
}

const typeOf = (f) => f.type ?? 'text';

/** A date written at token i: ISO "2026-12-01", "01/12/2026", "1 desember [2026]", "desember [2026]". */
function absoluteDateAt(tokens, i, now) {
  const t = tokens[i];
  if (!t) return null;
  let m = t.word.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) {
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return { range: [d, d], len: 1 };
  }
  m = t.word.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (m) {
    const d = new Date(+m[3], +m[2] - 1, +m[1]);
    return { range: [d, d], len: 1 };
  }
  const yearAt = (k) => (/^(19|20)\d{2}$/.test(tokens[k]?.word ?? '') ? Number(tokens[k].word) : null);
  if (/^\d{1,2}$/.test(t.word) && monthOf(tokens[i + 1]?.word) >= 0) {
    const month = monthOf(tokens[i + 1].word);
    const year = yearAt(i + 2);
    const d = new Date(year ?? now.getFullYear(), month, Number(t.word));
    return { range: [d, d], len: year ? 3 : 2 };
  }
  const month = monthOf(t.word);
  // a bare month name needs "bulan" before it or a year after it, so "mar" / "mei" in other text stay text
  if (month >= 0 && (yearAt(i + 1) || tokens[i - 1]?.word === 'bulan' || t.word.length >= 5)) {
    const year = yearAt(i + 1) ?? now.getFullYear();
    return { range: [new Date(year, month, 1), new Date(year, month + 1, 0)], len: yearAt(i + 1) ? 2 : 1 };
  }
  const year = yearAt(i);
  if (year && ['tahun', 'year'].includes(tokens[i - 1]?.word)) return { range: [new Date(year, 0, 1), new Date(year, 11, 31)], len: 1 };
  return null;
}

/** The fields of a type, the one named last (context) first. */
const pick = (fields, type, context) => (context && typeOf(context) === type ? context : fields.find((f) => typeOf(f) === type && f.smartDefault) ?? fields.find((f) => typeOf(f) === type));

/**
 * Reads `text` into filters for `fields` (FilterBar field definitions; fields and options may
 * carry `synonyms`, and one field per type may set `smartDefault` to receive unnamed values).
 *
 * Returns { filters, search, parts }:
 *   filters  [{ field, op, value }] ready for FilterBar / applyFilters
 *   search   the words that matched nothing, for the plain text search
 *   parts    [{ text, filter?: index }] the input split into recognized and plain pieces, in order
 * @param {string | null | undefined} text
 * @param {SmartFilterField[]} [fields]
 * @param {object} [options]
 * @param {Date} [options.now] Reference date for "bulan ini", "last week", ... (default now).
 * @param {'id' | 'en'} [options.lang] Default: guessed from the words.
 * @param {string[]} [options.stopWords] Extra words to ignore.
 * @returns {ParsedQuery}
 */
export function parseQuery(text, fields = [], { now = new Date(), lang, stopWords = [] } = {}) {
  const tokens = tokenize(String(text ?? ''));
  const language = lang ?? (tokens.some((t) => ['di', 'atas', 'bawah', 'bulan', 'juta', 'ini', 'dan', 'yang', 'antara', 'menunggu', 'ribu', 'rb', 'jt'].includes(t.word)) ? 'id' : 'en');
  const stops = new Set([...STOP_WORDS, ...stopWords.map(norm)]);
  const relatives = relativeRanges(now);
  const filters = [];
  const owner = new Array(tokens.length).fill(-1); // filter index per token, -2 = consumed helper word
  const namedField = new Array(tokens.length).fill(null); // field key a field-name token named
  let context = null; // the field named last
  let negate = false;

  const claim = (from, len, index) => {
    for (let k = from; k < from + len; k++) owner[k] = index;
  };
  const addFilter = (filter, from, len) => {
    // values for the same select field and op merge into one filter ("pending atau approved")
    const same = filters.findIndex((f) => f.field === filter.field && f.op === filter.op && Array.isArray(f.value) && ['in', 'notIn'].includes(f.op));
    if (same >= 0 && Array.isArray(filter.value)) {
      for (const v of filter.value) if (!filters[same].value.includes(v)) filters[same].value.push(v);
      claim(from, len, same);
      return same;
    }
    filters.push(filter);
    claim(from, len, filters.length - 1);
    return filters.length - 1;
  };

  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];

    // 1) relative date phrases: "bulan ini", "last week" (optionally "sebelum/sejak" in front)
    let rel = null;
    for (const [phrases, range] of relatives) {
      const hit = longestAt(tokens, i, phrases);
      if (hit && (!rel || hit.len > rel.len)) rel = { len: hit.len, range };
    }
    const abs = rel ? null : absoluteDateAt(tokens, i, now);
    const dateHit = rel ?? abs;
    if (dateHit) {
      const field = pick(fields, 'date', context);
      if (field) {
        const before = i > 0 && owner[i - 1] === -1 && DATE_BEFORE.includes(tokens[i - 1].word);
        const after = i > 0 && owner[i - 1] === -1 && DATE_AFTER.includes(tokens[i - 1].word);
        const [a, b] = dateHit.range;
        const value = before ? isoDay(a) : after ? isoDay(b) : a.getTime() === b.getTime() ? isoDay(a) : [isoDay(a), isoDay(b)];
        const op = before ? 'before' : after ? 'after' : Array.isArray(value) ? 'between' : 'on';
        const from = before || after ? i - 1 : i;
        // a second plain date on the same field widens the range ("hari ini atau kemarin")
        const earlier = !before && !after ? filters.findIndex((f) => f.field === field.key && ['on', 'between'].includes(f.op)) : -1;
        if (earlier >= 0) {
          const days = [...[].concat(filters[earlier].value), ...[].concat(value)].sort();
          filters[earlier] = { field: field.key, op: 'between', value: [days[0], days[days.length - 1]] };
          claim(from, i - from + dateHit.len, earlier);
          for (let k = from - 1; k >= 0 && owner[k] === -1 && OR_WORDS.includes(tokens[k].word); k--) owner[k] = earlier;
        } else addFilter({ field: field.key, op, value }, from, i - from + dateHit.len);
        if (abs && tokens[i - 1]?.word === 'bulan' && owner[i - 1] === -1) owner[i - 1] = owner[i];
        i += dateHit.len;
        context = null;
        continue;
      }
    }

    // 2) number comparisons: "di atas 100 juta", "antara 10 dan 20 jt", ">= 5"
    const between = BETWEEN.includes(t.word) ? numberAt(tokens, i + 1, language) : null;
    if (between) {
      const joinAt = i + 1 + between.len;
      const join = BETWEEN_JOIN.includes(tokens[joinAt]?.word);
      const second = join ? numberAt(tokens, joinAt + 1, language) : null;
      const field = pick(fields, 'number', context);
      if (second && field) {
        // "antara 10 dan 20 juta": a scale on the second number applies to both
        let lo = between.value;
        const hi = second.value;
        if (second.len === 2 && between.len === 1 && lo < hi / 1000) lo *= hi / readNumber(tokens[joinAt + 1].word);
        addFilter({ field: field.key, op: 'between', value: [Math.min(lo, hi), Math.max(lo, hi)] }, i, joinAt + 1 + second.len - i);
        i = joinAt + 1 + second.len;
        context = null;
        continue;
      }
    }
    let cmp = null;
    for (const [phrases, op] of COMPARATORS) {
      const hit = longestAt(tokens, i, phrases);
      if (hit && (!cmp || hit.len > cmp.len)) cmp = { len: hit.len, op };
    }
    if (cmp) {
      const num = numberAt(tokens, i + cmp.len, language);
      const field = num && pick(fields, 'number', context);
      if (num && field) {
        addFilter({ field: field.key, op: cmp.op, value: num.value }, i, cmp.len + num.len);
        i += cmp.len + num.len;
        context = null;
        continue;
      }
    }

    // 3) negation words: the next option goes into a notIn filter
    if (NEGATIONS.includes(t.word)) {
      negate = true;
      owner[i] = -2;
      i += 1;
      continue;
    }

    // 4) an option of a select field (longest phrase wins; the named field first)
    let opt = null;
    const selects = fields.filter((f) => typeOf(f) === 'select' && f.options?.length);
    const ordered = context && typeOf(context) === 'select' ? [context, ...selects.filter((f) => f !== context)] : selects;
    for (const field of ordered) {
      for (const option of field.options) {
        const hit = longestAt(tokens, i, optionNames(option));
        if (hit && (!opt || hit.len > opt.len)) opt = { len: hit.len, field, option };
      }
      if (opt && field === context) break;
    }
    // a distinctive word of an option label right after its field name: "vendor alfa"
    if (!opt && context && typeOf(context) === 'select' && t.word.length >= 3 && !stops.has(t.word)) {
      const found = context.options.filter((o) => norm(o.label).split(/\s+/).includes(t.word));
      if (found.length === 1) opt = { len: 1, field: context, option: found[0] };
    }
    if (opt) {
      const op = negate ? 'notIn' : 'in';
      // "bukan X" claims the negation word too
      const from = negate && owner[i - 1] === -2 ? i - 1 : i;
      addFilter({ field: opt.field.key, op, value: [opt.option.value] }, from, i - from + opt.len);
      i += opt.len;
      // "pending atau approved": an or-word keeps the field (and negation) for the next option
      if (OR_WORDS.includes(tokens[i]?.word)) {
        const next = tokens[i + 1] && opt.field.options.some((o) => longestAt(tokens, i + 1, optionNames(o)));
        if (next) {
          owner[i] = owner[i - 1];
          i += 1;
          context = opt.field;
          continue;
        }
      }
      negate = false;
      context = null;
      continue;
    }

    // 5) a field name sets the context for what follows ("status", "nilai", "jatuh tempo")
    let named = null;
    for (const field of fields) {
      const hit = longestAt(tokens, i, fieldNames(field));
      if (hit && (!named || hit.len > named.len)) named = { len: hit.len, field };
    }
    if (named) {
      context = named.field;
      claim(i, named.len, -2);
      for (let k = i; k < i + named.len; k++) namedField[k] = named.field.key;
      i += named.len;
      // a text field takes the next word as its value: "nomor po 2026-001"
      if (typeOf(named.field) === 'text' && tokens[i] && !stops.has(tokens[i].word)) {
        addFilter({ field: named.field.key, op: 'contains', value: tokens[i].raw }, i - named.len, named.len + 1);
        i += 1;
        context = null;
      } else if (typeOf(named.field) === 'number') {
        // "qty 10" = equal
        const num = numberAt(tokens, i, language);
        if (num) {
          addFilter({ field: named.field.key, op: 'eq', value: num.value }, i - named.len, named.len + num.len);
          i += num.len;
          context = null;
        }
      }
      continue;
    }

    // 6) a number with a scale word and no comparator: "100 juta" = equal to the default number field
    const bare = numberAt(tokens, i, language);
    if (bare && bare.len === 2) {
      const field = pick(fields, 'number', context);
      if (field) {
        addFilter({ field: field.key, op: 'eq', value: bare.value }, i, 2);
        i += 2;
        context = null;
        continue;
      }
    }
    i += 1;
  }

  // a field name belongs to the filter on that field that follows it, across helper words
  // ("status menunggu", "status yang menunggu", "nilai di atas 100 juta")
  const fieldWord = new Array(tokens.length).fill(false);
  for (let k = tokens.length - 1; k >= 0; k--) {
    if (owner[k] !== -2) continue;
    if (namedField[k]) fieldWord[k] = true;
    let n = k + 1;
    while (n < tokens.length && owner[n] === -1 && stops.has(tokens[n].word)) n++;
    const target = n < tokens.length ? owner[n] : -1;
    const fits = target >= 0 && (!namedField[k] || filters[target].field === namedField[k]);
    if (fits) for (let x = k; x < n; x++) owner[x] = target;
    else if (k > 0 && owner[k - 1] >= 0 && OR_WORDS.includes(tokens[k].word)) owner[k] = owner[k - 1];
    else owner[k] = -1;
  }

  // field names that led to nothing are not searched for ("status" alone says nothing about a row)
  const searchWords = tokens.filter((tk, k) => owner[k] === -1 && !fieldWord[k] && !stops.has(tk.word) && !OR_WORDS.includes(tk.word) && tk.word.length > 0).map((tk) => tk.raw);

  // parts: recognized runs and the plain text between them, covering the whole input
  const parts = [];
  const src = String(text ?? '');
  let pos = 0;
  for (let k = 0; k < tokens.length; k++) {
    const tk = tokens[k];
    const own = owner[k];
    const last = parts[parts.length - 1];
    const gap = src.slice(pos, tk.start);
    if (last && last.filter === (own >= 0 ? own : undefined) && (own >= 0 || true)) {
      last.text += gap + src.slice(tk.start, tk.end);
    } else {
      if (gap) {
        if (last && last.filter === undefined) last.text += gap;
        else parts.push({ text: gap });
      }
      const piece = { text: src.slice(tk.start, tk.end) };
      if (own >= 0) piece.filter = own;
      const prevPart = parts[parts.length - 1];
      if (prevPart && prevPart.filter === piece.filter) prevPart.text += piece.text;
      else parts.push(piece);
    }
    pos = tk.end;
  }
  if (pos < src.length) {
    const last = parts[parts.length - 1];
    if (last && last.filter === undefined) last.text += src.slice(pos);
    else parts.push({ text: src.slice(pos) });
  }

  return { filters, search: searchWords.join(' '), parts };
}

/**
 * Combines a parse result with filters already applied: same field replaced, others kept.
 * mode 'replace' drops the old filters entirely.
 * @param {Filter[]} [current]
 * @param {Filter[]} [next]
 * @param {'merge' | 'replace'} [mode]
 * @returns {Filter[]}
 */
export function mergeFilters(current = [], next = [], mode = 'merge') {
  if (mode === 'replace') return next;
  const fieldsInNext = new Set(next.map((f) => f.field));
  return [...current.filter((f) => !fieldsInNext.has(f.field)), ...next];
}
