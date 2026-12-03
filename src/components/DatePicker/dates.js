/*
 * Date helpers of DatePicker and RangePicker: local time, 'YYYY-MM-DD' strings (they compare correctly as text).
 */

export const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null; // rejects 2026-02-31
}

export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function addMonths(d, n) {
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  return new Date(first.getFullYear(), first.getMonth(), Math.min(d.getDate(), last));
}

export const startOfToday = () => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};

/** The 42 days (6 weeks, from Sunday) shown for the month of `d`. */
export function monthGrid(d) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

// ---- ranges ----

/** The two dates in order. */
export const orderRange = (a, b) => (a <= b ? [a, b] : [b, a]);

const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));

/** Built-in quick ranges, as functions of today; weeks run Monday to Sunday. */
const PRESETS = {
  today: (t) => [t, t],
  yesterday: (t) => [addDays(t, -1), addDays(t, -1)],
  last7Days: (t) => [addDays(t, -6), t],
  last30Days: (t) => [addDays(t, -29), t],
  thisWeek: (t) => [monday(t), addDays(monday(t), 6)],
  lastWeek: (t) => [addDays(monday(t), -7), addDays(monday(t), -1)],
  thisMonth: (t) => [new Date(t.getFullYear(), t.getMonth(), 1), new Date(t.getFullYear(), t.getMonth() + 1, 0)],
  lastMonth: (t) => [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)],
  thisQuarter: (t) => {
    const q = Math.floor(t.getMonth() / 3) * 3;
    return [new Date(t.getFullYear(), q, 1), new Date(t.getFullYear(), q + 3, 0)];
  },
  lastQuarter: (t) => {
    const q = Math.floor(t.getMonth() / 3) * 3 - 3;
    return [new Date(t.getFullYear(), q, 1), new Date(t.getFullYear(), q + 3, 0)];
  },
  thisYear: (t) => [new Date(t.getFullYear(), 0, 1), new Date(t.getFullYear(), 11, 31)],
  lastYear: (t) => [new Date(t.getFullYear() - 1, 0, 1), new Date(t.getFullYear() - 1, 11, 31)],
};

export const PRESET_NAMES = Object.keys(PRESETS);

/** The presets shown for `presets={true}`. */
export const DEFAULT_PRESETS = ['today', 'last7Days', 'last30Days', 'thisMonth', 'lastMonth', 'thisQuarter', 'thisYear'];

/**
 * A preset as [startISO, endISO]: a built-in name ('last7Days'), or { value } where value is
 * [start, end] (strings) or a function of today returning them. Unknown presets give null.
 */
export function presetRange(preset, today = startOfToday()) {
  const value = typeof preset === 'string' ? PRESETS[preset] : preset?.value;
  if (!value) return null;
  const range = typeof value === 'function' ? value(today) : value;
  if (!Array.isArray(range) || range.length !== 2) return null;
  const iso = range.map((d) => (d instanceof Date ? toISO(d) : d));
  return orderRange(iso[0], iso[1]);
}

/** Whether a range equals the preset's range today (to mark the active preset). */
export const isPreset = (range, preset, today) => {
  const p = presetRange(preset, today);
  return !!(p && range && p[0] === range[0] && p[1] === range[1]);
};
