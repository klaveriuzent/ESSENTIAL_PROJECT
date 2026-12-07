/*
 * Pure logic of SchemaForm: schema normalization, JSON conditions (visibleWhen / disabledWhen /
 * requiredWhen), defaults, rules from JSON, and the text shown in read-only mode.
 * No React, so node tests can run it.
 *
 * Trust: a schema is code, not data. Its `rules[].pattern` strings become regular expressions that run on
 * every keystroke (a badly written one can freeze the page), and `props` reach the input components
 * (for an upload field that includes where files are sent). Only load schemas written by a trusted
 * author (your own app or an admin screen), never from end users or other outside input; when a
 * schema could come from elsewhere, set SchemaForm's allowFieldProps to false (see safeFieldProps).
 */

/** @typedef {Record<string, any>} FormValues */

/**
 * A condition on one field; several ops must all pass, no op means "filled and not false".
 * @typedef {object} FieldCondition
 * @property {string} field Field name ("a.b" reads a nested value).
 * @property {any} [eq]
 * @property {any} [ne]
 * @property {any[]} [in]
 * @property {any[]} [notIn]
 * @property {any} [includes]
 * @property {number | string} [gt]
 * @property {number | string} [gte]
 * @property {number | string} [lt]
 * @property {number | string} [lte]
 * @property {boolean} [empty]
 * @property {boolean} [filled]
 * @property {boolean} [truthy]
 */

/**
 * A JSON condition: true / false, a field condition, { all }, { any }, { not }, or an array (= all).
 * @typedef {boolean | FieldCondition | { all: SchemaCondition[] } | { any: SchemaCondition[] } | { not: SchemaCondition } | SchemaCondition[]} SchemaCondition
 */

/**
 * One field of a schema.
 * @typedef {object} SchemaField
 * @property {string} [name]
 * @property {string} [type] 'text' (default), 'number', 'currency', 'select', 'date', 'checkbox', ...
 * @property {any} [label]
 * @property {number | 'full'} [span] Columns taken (1..columns); 'full' = the whole row.
 * @property {any} [defaultValue]
 * @property {boolean} [required]
 * @property {string} [requiredMessage]
 * @property {any[]} [rules] Form.Item rules; a `pattern` string becomes a RegExp.
 * @property {boolean} [disabled]
 * @property {SchemaCondition} [visibleWhen]
 * @property {SchemaCondition} [hiddenWhen]
 * @property {SchemaCondition} [disabledWhen]
 * @property {SchemaCondition} [requiredWhen]
 * @property {any[]} [options] Option list: { label, value } objects or plain values.
 * @property {string} [optionsKey] Name of an option list registered on the form.
 * @property {Record<string, any>} [props] Props for the input component.
 */

/**
 * @typedef {object} SchemaSection
 * @property {string} [key]
 * @property {any} [title]
 * @property {any} [description]
 * @property {number} [columns]
 * @property {SchemaCondition} [visibleWhen]
 * @property {SchemaCondition} [hiddenWhen]
 * @property {SchemaField[]} [fields]
 */

/**
 * A form schema (JSON).
 * @typedef {object} FormSchema
 * @property {string} [layout] 'vertical' (default), 'horizontal', ...
 * @property {number} [columns] 1..4.
 * @property {SchemaField[]} [fields] Top-level fields: a first section without a title.
 * @property {SchemaSection[]} [sections]
 */

/** @typedef {SchemaField & { type: string, key: string, label: any, span: number }} NormalizedSchemaField */
/** @typedef {SchemaSection & { key: string, columns: number, fields: NormalizedSchemaField[] }} NormalizedSchemaSection */
/** @typedef {{ layout: string, columns: number, sections: NormalizedSchemaSection[] }} NormalizedSchema */

/**
 * A problem found by validateSchema.
 * @typedef {object} SchemaProblem
 * @property {'notObject' | 'missingName' | 'duplicateName' | 'unknownType' | 'unknownField' | 'missingOptions'} code
 * @property {string} path e.g. "sections[0].fields[2]".
 * @property {string} [name] The field concerned.
 * @property {string} [type] For 'unknownType'.
 * @property {string} [key] For 'missingOptions': the optionsKey.
 */

export const MAX_COLUMNS = 4;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** @type {(v: unknown) => boolean} */
export const isEmptyValue = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Path parts that would reach an object's prototype instead of its own data. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** @type {(obj: unknown, key: string) => boolean} */
const ownKey = (obj, key) => obj !== null && typeof obj === 'object' && !UNSAFE_KEYS.has(key) && Object.hasOwn(obj, key);

/**
 * A field's value; "a.b" reads a nested value when there is no flat "a.b" key.
 * Only own keys are read: '__proto__', 'constructor' and 'prototype' never are.
 * @param {FormValues | null | undefined} values
 * @param {string | null | undefined} name
 * @returns {any}
 */
export function valueAt(values, name) {
  if (!values || name === undefined || name === null) return undefined;
  const key = String(name);
  if (ownKey(values, key)) return values[key];
  if (typeof name !== 'string' || !name.includes('.')) return undefined;
  let v = values;
  for (const k of name.split('.')) {
    if (!ownKey(v, k)) return undefined;
    v = v[k];
  }
  return v;
}

/** Numbers and numeric strings compare as numbers; two strings (e.g. ISO dates) compare as text. */
function comparable(a, b) {
  const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : null);
  const na = num(a);
  const nb = num(b);
  if (na !== null && nb !== null) return [na, nb];
  if (typeof a === 'string' && typeof b === 'string') return [a, b];
  return null;
}

const OPS = {
  eq: (v, x) => v === x,
  ne: (v, x) => v !== x,
  in: (v, x) => Array.isArray(x) && (Array.isArray(v) ? v.some((i) => x.includes(i)) : x.includes(v)),
  notIn: (v, x) => Array.isArray(x) && !(Array.isArray(v) ? v.some((i) => x.includes(i)) : x.includes(v)),
  includes: (v, x) => (Array.isArray(v) ? v.includes(x) : typeof v === 'string' && v.includes(x)),
  gt: (v, x) => { const c = comparable(v, x); return !!c && c[0] > c[1]; },
  gte: (v, x) => { const c = comparable(v, x); return !!c && c[0] >= c[1]; },
  lt: (v, x) => { const c = comparable(v, x); return !!c && c[0] < c[1]; },
  lte: (v, x) => { const c = comparable(v, x); return !!c && c[0] <= c[1]; },
  empty: (v, x) => isEmptyValue(v) === !!x,
  filled: (v, x) => !isEmptyValue(v) === !!x,
  truthy: (v, x) => !!v === !!x,
};
/** @type {string[]} */
export const CONDITION_OPS = Object.keys(OPS);

/**
 * Evaluates a JSON condition against the form values.
 *   true / false
 *   { field: 'type', eq: 'capex' }            ops: eq ne in notIn includes gt gte lt lte empty filled truthy
 *   { field: 'amount', gt: 1000, lte: 5000 }  several ops on one field must all pass
 *   { field: 'urgent' }                       no op: the value is filled and not false
 *   { all: [...] } / { any: [...] } / { not: cond }, and an array = all
 * `fallback` is returned for an empty (undefined / null) condition.
 * @param {SchemaCondition | null | undefined} cond
 * @param {FormValues | null | undefined} values
 * @param {boolean} [fallback]
 * @returns {boolean}
 */
export function evalCondition(cond, values, fallback = true) {
  if (cond === undefined || cond === null) return fallback;
  if (typeof cond === 'boolean') return cond;
  if (Array.isArray(cond)) return cond.every((c) => evalCondition(c, values, true));
  if (!isObj(cond)) return fallback;
  if (cond.all) return cond.all.every((c) => evalCondition(c, values, true));
  if (cond.any) return cond.any.some((c) => evalCondition(c, values, false));
  if ('not' in cond) return !evalCondition(cond.not, values, false);
  if (cond.field === undefined) return fallback;
  const value = valueAt(values, cond.field);
  const ops = Object.keys(cond).filter((k) => k in OPS);
  if (!ops.length) return !isEmptyValue(value) && value !== false;
  return ops.every((op) => OPS[op](value, cond[op]));
}

/** Field names a condition reads (to check a schema for references to fields that do not exist).
 * @param {SchemaCondition | null | undefined} cond
 * @param {string[]} [out]
 * @returns {string[]}
 */
export function conditionFields(cond, out = []) {
  if (Array.isArray(cond)) cond.forEach((c) => conditionFields(c, out));
  else if (isObj(cond)) {
    if (cond.all) conditionFields(cond.all, out);
    if (cond.any) conditionFields(cond.any, out);
    if ('not' in cond) conditionFields(cond.not, out);
    if (cond.field !== undefined) out.push(cond.field);
  }
  return out;
}

const clampColumns = (n, fallback = 1) => {
  const v = Math.round(Number(n));
  return Number.isFinite(v) && v >= 1 ? Math.min(v, MAX_COLUMNS) : fallback;
};

function normalizeField(field, i, columns) {
  const f = isObj(field) ? field : {};
  const span = f.span === 'full' ? columns : clampColumns(f.span ?? 1);
  return { ...f, type: f.type ?? 'text', key: f.name ?? `field-${i}`, label: f.label ?? f.name, span: Math.min(span, columns) };
}

/**
 * { layout, columns, sections: [{ key, title?, description?, columns, visibleWhen?, fields }] }.
 * Top-level `fields` become a first section without a title. Every field gets a type ('text'),
 * a key, a label (the name) and a span (1..columns; 'full' = the whole row).
 * @param {FormSchema | null | undefined} schema
 * @returns {NormalizedSchema}
 */
export function normalizeSchema(schema) {
  const s = isObj(schema) ? schema : {};
  const columns = clampColumns(s.columns ?? 1);
  const sections = [];
  let n = 0;
  if (Array.isArray(s.fields) && s.fields.length) {
    sections.push({ key: 'section-root', columns, fields: s.fields.map((f) => normalizeField(f, n++, columns)) });
  }
  (Array.isArray(s.sections) ? s.sections : []).forEach((sec, i) => {
    const sc = isObj(sec) ? sec : {};
    const cols = clampColumns(sc.columns ?? columns);
    sections.push({ ...sc, key: sc.key ?? `section-${i}`, columns: cols, fields: (Array.isArray(sc.fields) ? sc.fields : []).map((f) => normalizeField(f, n++, cols)) });
  });
  return { layout: s.layout ?? 'vertical', columns, sections };
}

/**
 * Every field of a (normalized or raw) schema, in order.
 * @param {FormSchema | null | undefined} schema
 * @returns {NormalizedSchemaField[]}
 */
export function schemaFields(schema) {
  return normalizeSchema(schema).sections.flatMap((s) => s.fields);
}

/**
 * { name: defaultValue } of the fields that have one.
 * @param {FormSchema | null | undefined} schema
 * @returns {FormValues}
 */
export function schemaDefaults(schema) {
  /** @type {FormValues} */
  const out = {};
  for (const f of schemaFields(schema)) if (f.name !== undefined && f.defaultValue !== undefined && !UNSAFE_KEYS.has(String(f.name))) out[f.name] = f.defaultValue;
  return out;
}

/** A JSON regex: "^PR-\\d+$" or "/^pr-\\d+$/i". Invalid patterns are dropped (never throw while typing a schema).
 * The pattern runs as written, so it must come from a trusted schema author (see the note at the top).
 * @param {unknown} pattern
 * @returns {RegExp | undefined}
 */
export function toRegExp(pattern) {
  if (pattern instanceof RegExp) return pattern;
  if (typeof pattern !== 'string') return undefined;
  try {
    const m = pattern.match(/^\/(.+)\/([a-z]*)$/);
    return m ? new RegExp(m[1], m[2]) : new RegExp(pattern);
  } catch {
    return undefined;
  }
}

/** field.props keys dropped by safeFieldProps: where an upload sends files, and with what credentials. */
export const RISKY_FIELD_PROPS = ['action', 'headers', 'withCredentials', 'customRequest', 'data', 'dangerouslySetInnerHTML'];

/**
 * A field's `props` without the keys that could send data elsewhere or run code: action, headers,
 * withCredentials, customRequest, data, dangerouslySetInnerHTML and every event handler (on...).
 * Used by SchemaForm when allowFieldProps is false.
 * @param {Record<string, any> | null | undefined} props
 * @returns {Record<string, any>}
 */
export function safeFieldProps(props) {
  /** @type {Record<string, any>} */
  const out = {};
  if (!isObj(props)) return out;
  for (const [k, v] of Object.entries(/** @type {Record<string, any>} */ (props))) {
    if (RISKY_FIELD_PROPS.includes(k) || /^on[A-Z]/.test(k) || UNSAFE_KEYS.has(k)) continue;
    out[k] = v;
  }
  return out;
}

/**
 * Form.Item rules of a field: its JSON rules (pattern strings become RegExp), a required rule from
 * `required` / `requiredWhen`, an email rule for type 'email', and for a single checkbox a required
 * rule that wants it checked (checkedMessage: text or (label) => text).
 * @param {SchemaField} field
 * @param {FormValues} [values]
 * @param {string | ((label: any) => string)} [checkedMessage]
 * @returns {any[]}
 */
export function fieldRules(field, values = {}, checkedMessage = (label) => `${label} must be checked`) {
  const rules = (Array.isArray(field.rules) ? field.rules : []).map((r) => {
    if (!isObj(r) || r.pattern === undefined) return r;
    const pattern = toRegExp(r.pattern);
    const { pattern: _p, ...rest } = r;
    return pattern ? { ...rest, pattern } : rest;
  });
  const required = field.required === true || (field.requiredWhen !== undefined && evalCondition(field.requiredWhen, values, false));
  const hasRequired = rules.some((r) => isObj(r) && r.required);
  if (required && !hasRequired) rules.unshift(field.requiredMessage ? { required: true, message: field.requiredMessage } : { required: true });
  if (!required && hasRequired && field.requiredWhen !== undefined) return rules.filter((r) => !(isObj(r) && r.required));
  if (field.type === 'email' && !rules.some((r) => isObj(r) && r.type === 'email')) rules.push({ type: 'email' });
  // a single checkbox is "filled" when unchecked too (false): required means it must be checked
  if (field.type === 'checkbox') {
    return rules.map((r) => {
      if (!isObj(r) || !r.required || r.validator) return r;
      const text = r.message ?? (typeof checkedMessage === 'function' ? checkedMessage(field.label ?? field.name) : checkedMessage);
      return { ...r, validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(text))) };
    });
  }
  return rules;
}

/**
 * Whether a field / section shows, and whether a field is disabled, for these values.
 * @type {(item: { visibleWhen?: SchemaCondition, hiddenWhen?: SchemaCondition }, values: FormValues | null | undefined) => boolean}
 */
export const isVisible = (item, values) => evalCondition(item.visibleWhen, values, true) && !(item.hiddenWhen !== undefined && evalCondition(item.hiddenWhen, values, false));
/** @type {(item: { disabled?: boolean, disabledWhen?: SchemaCondition }, values: FormValues | null | undefined) => boolean} */
export const isDisabled = (item, values) => item.disabled === true || evalCondition(item.disabledWhen, values, false);

/**
 * Names of the fields currently shown (field and its section visible).
 * @param {FormSchema | null | undefined} schema
 * @param {FormValues | null | undefined} values
 * @returns {string[]}
 */
export function visibleFieldNames(schema, values) {
  const norm = normalizeSchema(schema);
  const names = [];
  for (const sec of norm.sections) {
    if (!isVisible(sec, values)) continue;
    for (const f of sec.fields) if (f.name !== undefined && isVisible(f, values)) names.push(f.name);
  }
  return names;
}

/**
 * The values without the schema fields that are hidden now; keys the schema does not know stay.
 * @param {FormSchema | null | undefined} schema
 * @param {FormValues | null | undefined} values
 * @returns {FormValues}
 */
export function visibleValues(schema, values) {
  const all = schemaFields(schema).map((f) => f.name).filter((n) => n !== undefined);
  const shown = new Set(visibleFieldNames(schema, values));
  const out = {};
  for (const [k, v] of Object.entries(values ?? {})) if (!all.includes(k) || shown.has(k)) out[k] = v;
  return out;
}

/** Option list of a field: its own `options`, or the list registered under `optionsKey`. Strings become { label, value }.
 * @param {SchemaField} field
 * @param {Record<string, any[]> | null} [optionsMap]
 * @returns {Array<{ label?: any, value?: any, [extra: string]: any }> | undefined}
 */
export function optionsOf(field, optionsMap) {
  const raw = field.options ?? (field.optionsKey !== undefined && optionsMap && ownKey(optionsMap, String(field.optionsKey)) ? optionsMap[field.optionsKey] : undefined);
  if (!Array.isArray(raw)) return undefined;
  return raw.map((o) => (isObj(o) ? o : { label: String(o), value: o }));
}

/**
 * Problems in a schema, for editors that let people type one: [{ code, path, name?, type? }].
 * codes: 'missingName', 'duplicateName', 'unknownType', 'unknownField' (a condition reads a field
 * the schema does not have), 'missingOptions' (optionsKey without a list).
 * @param {FormSchema | null | undefined} schema
 * @param {object} [options]
 * @param {string[]} [options.types] Field types the form knows; others give 'unknownType'.
 * @param {Record<string, any[]>} [options.options] Registered option lists, for 'missingOptions'.
 * @returns {SchemaProblem[]}
 */
export function validateSchema(schema, { types, options } = {}) {
  const problems = [];
  if (!isObj(schema)) return [{ code: 'notObject', path: '' }];
  const seen = new Set();
  const names = new Set(schemaFields(schema).map((f) => f.name).filter((n) => n !== undefined));
  const checkConditions = (item, path) => {
    for (const c of [item.visibleWhen, item.hiddenWhen, item.disabledWhen, item.requiredWhen]) {
      for (const n of conditionFields(c)) if (!names.has(n)) problems.push({ code: 'unknownField', path, name: n });
    }
  };
  const checkFields = (fields, base) =>
    (Array.isArray(fields) ? fields : []).forEach((f, fi) => {
      const path = `${base}[${fi}]`;
      if (!isObj(f) || f.name === undefined || f.name === '') {
        problems.push({ code: 'missingName', path });
        return;
      }
      if (seen.has(f.name)) problems.push({ code: 'duplicateName', path, name: f.name });
      seen.add(f.name);
      const type = f.type ?? 'text';
      if (types && !types.includes(type)) problems.push({ code: 'unknownType', path, name: f.name, type });
      if (f.optionsKey !== undefined && f.options === undefined && options && !options[f.optionsKey]) problems.push({ code: 'missingOptions', path, name: f.name, key: f.optionsKey });
      checkConditions(f, path);
    });
  checkFields(schema.fields, 'fields');
  (Array.isArray(schema.sections) ? schema.sections : []).forEach((sec, si) => {
    if (!isObj(sec)) return;
    checkConditions(sec, `sections[${si}]`);
    checkFields(sec.fields, `sections[${si}].fields`);
  });
  return problems;
}

// ---- read-only text ----

/** Label of a value in a flat option list (also searches option groups' `options`). */
function labelIn(options, value) {
  for (const o of options ?? []) {
    if (Array.isArray(o.options)) {
      const hit = labelIn(o.options, value);
      if (hit !== undefined) return hit;
    } else if (o.value === value) return o.label ?? String(value);
  }
  return undefined;
}

/** Label of a node (by value or key) in a tree (children). */
function labelInTree(nodes, value) {
  for (const n of nodes ?? []) {
    if (n.value === value || n.key === value) return n.label ?? n.title ?? String(value);
    const hit = labelInTree(n.children, value);
    if (hit !== undefined) return hit;
  }
  return undefined;
}

/**
 * "Rp 12.500.000" / "12.500" with the given number locale (default id-ID).
 * @param {unknown} value
 * @param {object} [options]
 * @param {string} [options.numberLocale]
 * @param {number} [options.digits] Fixed decimals (default 0 to 2).
 * @param {string} [options.prefix] e.g. 'Rp'.
 * @returns {string}
 */
export function formatNumber(value, { numberLocale = 'id-ID', digits, prefix } = {}) {
  if (typeof value !== 'number' || Number.isNaN(value)) return String(value);
  let text;
  try {
    text = new Intl.NumberFormat(numberLocale, { minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 2 }).format(value);
  } catch {
    text = String(value);
  }
  return prefix ? `${prefix} ${text}` : text;
}

/** "2026-03-14" -> "14 Mar 2026" (local date, no time zone shift); other text stays as it is.
 * @param {unknown} value
 * @param {string} [lang]
 * @returns {string}
 */
export function formatDate(value, lang = 'id-ID') {
  if (typeof value !== 'string') return String(value);
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!m) return value;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0));
  try {
    const opts = { day: 'numeric', month: 'short', year: 'numeric', ...(m[4] ? { hour: '2-digit', minute: '2-digit' } : {}) };
    return new Intl.DateTimeFormat(lang, opts).format(d);
  } catch {
    return value;
  }
}

/**
 * Text of a value in read-only mode, or '' when empty. ctx: { options, numberLocale, lang, yes, no, separator }.
 * @param {SchemaField} field
 * @param {any} value
 * @param {{ options?: any[], numberLocale?: string, lang?: string, yes?: string, no?: string, separator?: string }} [ctx]
 * @returns {string}
 */
export function displayText(field, value, ctx = {}) {
  const { options, numberLocale, lang, yes = 'Yes', no = 'No', separator = ', ' } = ctx;
  const type = field.type ?? 'text';
  const props = field.props ?? {};
  if (type === 'checkbox' || type === 'switch') return value ? yes : no;
  if (isEmptyValue(value)) return '';
  switch (type) {
    case 'number':
      return formatNumber(value, { numberLocale, digits: props.precision, prefix: props.prefix });
    case 'currency':
      return formatNumber(value, { numberLocale, digits: props.precision ?? 0, prefix: props.prefix === null ? undefined : (props.prefix ?? 'Rp') });
    case 'slider':
      return Array.isArray(value) ? value.map((v) => formatNumber(v, { numberLocale })).join(' – ') : formatNumber(value, { numberLocale });
    case 'rate':
      return `${value} / ${props.count ?? 5}`;
    case 'date':
      return formatDate(value, lang);
    case 'daterange':
      return Array.isArray(value) ? value.map((v) => (v ? formatDate(v, lang) : '…')).join(' – ') : formatDate(value, lang);
    case 'select':
    case 'multiselect':
    case 'radio':
    case 'checkboxgroup':
    case 'autocomplete': {
      const list = Array.isArray(value) ? value : [value];
      return list.map((v) => labelIn(options, v) ?? String(v)).join(separator);
    }
    case 'treeselect': {
      const list = Array.isArray(value) ? value : [value];
      return list.map((v) => labelInTree(options, v) ?? String(v)).join(separator);
    }
    case 'cascader': {
      const path = Array.isArray(value) ? value : [value];
      const labels = [];
      let level = options;
      for (const v of path) {
        const node = (level ?? []).find((o) => o.value === v);
        labels.push(node?.label ?? String(v));
        level = node?.children;
      }
      return labels.join(props.separator ?? ' / ');
    }
    case 'tags':
      return Array.isArray(value) ? value.join(separator) : String(value);
    case 'upload':
      return Array.isArray(value) ? value.map((f) => f?.name ?? '').filter(Boolean).join(separator) : '';
    case 'password':
      return '••••••••';
    default:
      if (Array.isArray(value)) return value.map((v) => (isObj(v) ? (v.label ?? v.name ?? JSON.stringify(v)) : String(v))).join(separator);
      if (isObj(value)) return value.label ?? value.name ?? JSON.stringify(value);
      return String(value);
  }
}

/** Grid classes per column count: one column on phones, then up to `columns`. Full literal strings for Tailwind.
 * @type {Record<number, string>}
 */
export const GRID_CLASS = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

/** Span classes for a field taking `span` of `columns` (on the 2-column step a span of 2+ fills the row).
 * @param {number} span
 * @param {number} columns
 * @returns {string}
 */
export function spanClass(span, columns) {
  if (columns <= 1 || span <= 1) return '';
  if (span >= columns) return 'col-span-full';
  if (span === 2) return 'sm:col-span-2';
  return 'sm:col-span-2 lg:col-span-3'; // span 3 of 4
}
