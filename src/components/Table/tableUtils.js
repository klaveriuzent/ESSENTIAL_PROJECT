/*
 * Pure data helpers of Table: reading values, column keys, sorting and filter-row matching.
 */

export const VALUELESS = ['isempty', 'isnotempty'];
export const defaultOperator = (type) => (type === 'text' ? 'contains' : 'eq');

/** dataIndex 'name' reads record.name, ['vendor', 'name'] reads record.vendor.name. */
export const getValue = (record, dataIndex) =>
  dataIndex === undefined ? undefined : [].concat(dataIndex).reduce((v, k) => v?.[k], record);

export const columnKey = (col, i) => col.key ?? (col.dataIndex !== undefined ? [].concat(col.dataIndex).join('.') : `col-${i}`);

/** Default comparison for `sorter: true`: numbers numerically, everything else as text. */
export function defaultCompare(a, b) {
  if (a === b) return 0;
  if (a === null || a === undefined || a === '') return 1;
  if (b === null || b === undefined || b === '') return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

/** Filter row matching, per column filterType. */
export function matchesRowFilter(value, filter, type) {
  if (!filter) return true;
  const operator = filter.operator ?? defaultOperator(type);
  const empty = value === null || value === undefined || value === '';
  if (operator === 'isempty') return empty;
  if (operator === 'isnotempty') return !empty;
  if (filter.value === '' || filter.value === undefined) return true;
  if (type === 'boolean') return Boolean(value) === (filter.value === 'true');
  if (type === 'number' || type === 'date') {
    const norm = (v) => {
      if (v === null || v === undefined || v === '') return null;
      if (type === 'number') return Number(v);
      // "2026-12-01" is read by Date as UTC midnight, a datetime or Date as local time: read plain
      // dates as local too, so "equals" matches the same calendar day in every timezone
      const plain = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
      const d = plain ? new Date(+plain[1], plain[2] - 1, +plain[3]) : new Date(v);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    };
    const x = norm(value);
    const y = norm(filter.value);
    if (y === null || Number.isNaN(y)) return true;
    if (x === null) return false;
    switch (operator) {
      case 'neq': return x !== y;
      case 'gt': return x > y;
      case 'gte': return x >= y;
      case 'lt': return x < y;
      case 'lte': return x <= y;
      default: return x === y;
    }
  }
  const a = String(value ?? '').toLowerCase();
  const b = String(filter.value).toLowerCase();
  switch (operator) {
    case 'doesnotcontain': return !a.includes(b);
    case 'startswith': return a.startsWith(b);
    case 'endswith': return a.endsWith(b);
    case 'eq': return a === b;
    case 'neq': return a !== b;
    default: return a.includes(b);
  }
}
