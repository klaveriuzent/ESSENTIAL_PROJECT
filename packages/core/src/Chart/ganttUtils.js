/*
 * Date and layout math for Gantt (no JSX, so node:test can import it). Dates are whole days:
 * day numbers counted in UTC from 1970-01-01, so time zones and daylight saving never shift a bar.
 */
import { dayDate, dayNumber, weekdayOf } from './chartLayouts.js';

export { dayDate, dayNumber, weekdayOf };

/** Pixels per day for each zoom level. */
export const SCALE_PX = { day: 32, week: 14, month: 4.5 };

/**
 * Tasks made ready to draw: [{ ...task, s, e, days, milestone }] with s = start day and e = the day
 * after the end (end is inclusive in the data). A task without an end, or a milestone, lasts 0 days at
 * its start. Tasks without a readable start are dropped.
 */
export function normalizeTasks(tasks) {
  const out = [];
  for (const t of Array.isArray(tasks) ? tasks : []) {
    const s = dayNumber(t?.start);
    if (s == null) continue;
    const endDay = dayNumber(t.end);
    const milestone = !!t.milestone || endDay == null;
    const e = milestone ? s : Math.max(s, endDay) + 1;
    out.push({ ...t, id: t.id ?? t.name, s, e, days: e - s, milestone, progress: clamp01(t.progress) });
  }
  return out;
}

const clamp01 = (p) => (Number.isFinite(p) ? Math.min(1, Math.max(0, p > 1 ? p / 100 : p)) : null);

/** First day of the month / week (Monday) holding day n. */
export function monthStart(n) {
  const d = dayDate(n);
  return dayNumber(new Date(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
export const weekStart = (n) => n - ((weekdayOf(n) + 6) % 7);

/** Days in the month that holds day n. */
export function monthLength(n) {
  const d = dayDate(n);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

/**
 * Visible day range for the tasks at a zoom level, padded and aligned: [from, to) day numbers.
 * Day zoom: from the Monday before the first task to 7 days after the last; week zoom: whole weeks
 * plus one either side; month zoom: whole months plus one after.
 */
export function timeRange(tasks, scale, today) {
  if (!tasks.length) {
    const t = today ?? dayNumber(new Date());
    return [weekStart(t), weekStart(t) + 28];
  }
  let lo = Math.min(...tasks.map((t) => t.s));
  let hi = Math.max(...tasks.map((t) => t.e));
  if (today != null && today >= lo - 31 && today <= hi + 31) {
    lo = Math.min(lo, today);
    hi = Math.max(hi, today + 1);
  }
  if (scale === 'month') {
    const from = monthStart(lo);
    let to = monthStart(hi - 1);
    to += monthLength(to);
    return [from, to + monthLength(to)];
  }
  if (scale === 'week') return [weekStart(lo) - 7, weekStart(hi - 1) + 14];
  return [weekStart(lo), hi + 7];
}

/**
 * Header cells for a range: { top: [{ from, to, date }], bottom: [{ from, to, date }] } where top is
 * months (day / week zoom) or years (month zoom) and bottom is days, weeks or months. from / to are
 * day numbers, clipped to the range.
 */
export function headerCells(from, to, scale) {
  const top = [];
  const bottom = [];
  const clip = (a, b) => [Math.max(from, a), Math.min(to, b)];
  if (scale === 'month') {
    for (let m = monthStart(from); m < to; m += monthLength(m)) {
      const [a, b] = clip(m, m + monthLength(m));
      bottom.push({ from: a, to: b, date: dayDate(m) });
    }
    let y = dayNumber(new Date(dayDate(from).getUTCFullYear(), 0, 1));
    while (y < to) {
      const next = dayNumber(new Date(dayDate(y).getUTCFullYear() + 1, 0, 1));
      const [a, b] = clip(y, next);
      top.push({ from: a, to: b, date: dayDate(y) });
      y = next;
    }
    return { top, bottom };
  }
  if (scale === 'week') {
    for (let w = weekStart(from); w < to; w += 7) {
      const [a, b] = clip(w, w + 7);
      bottom.push({ from: a, to: b, date: dayDate(w) });
    }
  } else {
    for (let d = from; d < to; d++) bottom.push({ from: d, to: d + 1, date: dayDate(d), weekend: weekdayOf(d) === 0 || weekdayOf(d) === 6 });
  }
  for (let m = monthStart(from); m < to; m += monthLength(m)) {
    const [a, b] = clip(m, m + monthLength(m));
    top.push({ from: a, to: b, date: dayDate(m) });
  }
  return { top, bottom };
}

/**
 * Rows in display order: tasks grouped by `group` (first-seen order), each group preceded by a
 * summary row { type: 'group', name, s, e, progress, count } unless the group is collapsed.
 * Tasks without a group come first, ungrouped.
 */
export function ganttRows(tasks, collapsed = new Set()) {
  const loose = tasks.filter((t) => t.group == null);
  const groups = [];
  const byName = new Map();
  for (const t of tasks) {
    if (t.group == null) continue;
    const name = String(t.group);
    if (!byName.has(name)) {
      byName.set(name, []);
      groups.push(name);
    }
    byName.get(name).push(t);
  }
  const rows = loose.map((t) => ({ type: 'task', task: t }));
  for (const name of groups) {
    const list = byName.get(name);
    const s = Math.min(...list.map((t) => t.s));
    const e = Math.max(...list.map((t) => t.e));
    const timed = list.filter((t) => !t.milestone && t.progress != null);
    const total = timed.reduce((sum, t) => sum + t.days, 0);
    const progress = total ? timed.reduce((sum, t) => sum + t.days * t.progress, 0) / total : null;
    rows.push({ type: 'group', name, s, e, progress, count: list.length, open: !collapsed.has(name) });
    if (!collapsed.has(name)) for (const t of list) rows.push({ type: 'task', task: t });
  }
  return rows;
}

/**
 * Finish-to-start arrow from a task bar's end (x1, y1) to another's start (x2, y2): an elbow path that
 * leaves to the right, drops to the target row and enters from the left, going around when the target
 * starts before the source ends.
 */
export function dependencyPath(x1, y1, x2, y2, rowHeight) {
  const out = 8;
  if (x2 - x1 >= out * 2) {
    const mx = x1 + out;
    return `M${x1} ${y1}H${mx}V${y2}H${x2 - 1}`;
  }
  const mid = y1 + (y2 > y1 ? rowHeight / 2 : -rowHeight / 2);
  return `M${x1} ${y1}H${x1 + out}V${mid}H${x2 - out}V${y2}H${x2 - 1}`;
}
