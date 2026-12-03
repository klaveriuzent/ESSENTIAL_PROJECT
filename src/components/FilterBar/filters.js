/*
 * Pure logic of FilterBar. A filter is { field, op, value }; all filters must match (AND).
 * Field types: text, number, select (options), date ('YYYY-MM-DD' values or Dates).
 */

export const OPERATORS = {
  text: ['contains', 'notContains', 'eq', 'startsWith'],
  number: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'between'],
  select: ['in', 'notIn'],
  date: ['between', 'on', 'before', 'after'],
};

export const operatorsOf = (field) => field.operators ?? OPERATORS[field.type ?? 'text'] ?? OPERATORS.text;

/** The value of a row for a field: getValue(row), or row[dataIndex ?? key]. */
export const valueOf = (row, field) => (field.getValue ? field.getValue(row) : row[field.dataIndex ?? field.key]);

const blank = (v) => v === undefined || v === null || v === '';

/** Whether a filter has what it needs to be applied. */
export function isComplete(filter) {
  const v = filter?.value;
  if (filter?.op === 'between') return Array.isArray(v) && !blank(v[0]) && !blank(v[1]);
  if (Array.isArray(v)) return v.length > 0;
  return !blank(v);
}

const pad = (n) => String(n).padStart(2, '0');
const day = (v) => (v instanceof Date ? `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}` : String(v ?? '').slice(0, 10));
const lower = (v) => String(v ?? '').toLowerCase();

/** Whether one row passes one filter. */
export function matches(row, filter, field) {
  const v = valueOf(row, field);
  const x = filter.value;
  const type = field.type ?? 'text';
  const num = Number(v);
  switch (filter.op) {
    case 'contains':
      return lower(v).includes(lower(x));
    case 'notContains':
      return !lower(v).includes(lower(x));
    case 'startsWith':
      return lower(v).startsWith(lower(x));
    case 'eq':
      return type === 'number' ? !blank(v) && num === Number(x) : lower(v) === lower(x);
    case 'ne':
      return type === 'number' ? blank(v) || num !== Number(x) : lower(v) !== lower(x);
    case 'gt':
      return !blank(v) && num > Number(x);
    case 'gte':
      return !blank(v) && num >= Number(x);
    case 'lt':
      return !blank(v) && num < Number(x);
    case 'lte':
      return !blank(v) && num <= Number(x);
    case 'between':
      if (blank(v)) return false;
      if (type === 'date') return day(v) >= x[0] && day(v) <= x[1];
      return num >= Math.min(Number(x[0]), Number(x[1])) && num <= Math.max(Number(x[0]), Number(x[1]));
    case 'in':
    case 'notIn': {
      const has = [].concat(v).some((item) => [].concat(x).includes(item));
      return filter.op === 'in' ? has : !has;
    }
    case 'on':
      return !blank(v) && day(v) === x;
    case 'before':
      return !blank(v) && day(v) < x;
    case 'after':
      return !blank(v) && day(v) > x;
    default:
      return true;
  }
}

/** Display text of a field value (option labels for select fields). */
export function textOf(row, field) {
  const v = valueOf(row, field);
  if (field.type === 'select' && field.options) {
    return []
      .concat(v)
      .map((item) => field.options.find((o) => o.value === item)?.label ?? item)
      .join(' ');
  }
  return blank(v) ? '' : String(v);
}

/**
 * Rows that pass every complete filter and contain the search text in one of the searchable fields
 * (fields without searchable: false).
 */
export function applyFilters(rows, filters = [], fields = [], search = '') {
  const byKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const active = filters.filter((f) => byKey[f.field] && isComplete(f));
  const q = lower(search).trim();
  const searchable = fields.filter((f) => f.searchable !== false);
  return rows.filter((row) => active.every((f) => matches(row, f, byKey[f.field])) && (!q || searchable.some((f) => lower(textOf(row, f)).includes(q))));
}

/** Short text of a filter value for its chip: "Pending, Approved +1", "10 – 20", "2026-12-01 – 2026-12-31". */
export function describeValue(filter, field, max = 2) {
  const v = filter.value;
  const fmt = (x) => (field.type === 'number' && typeof x === 'number' ? x.toLocaleString() : String(x));
  if (filter.op === 'between' && Array.isArray(v)) return `${fmt(v[0])} – ${fmt(v[1])}`;
  if (Array.isArray(v)) {
    const labels = v.map((item) => field.options?.find((o) => o.value === item)?.label ?? String(item));
    return labels.length > max ? `${labels.slice(0, max).join(', ')} +${labels.length - max}` : labels.join(', ');
  }
  return blank(v) ? '' : fmt(v);
}
