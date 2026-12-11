/*
 * S-curve math (no JSX, so node:test can import it): cumulative plan against cumulative actual over time,
 * as amounts and as a share of the total, the gap between them, and the curve made from Gantt tasks.
 */
import { dayDate, dayNumber } from './chartLayouts.ts';
import { monthStart, normalizeTasks, weekStart } from './ganttUtils.ts';
import type { GanttTaskInput } from './ganttUtils.ts';

/** One period of an S-curve. */
export interface SCurvePoint {
  /** The period as given (x axis). */
  period: string;
  /** Cumulative plan up to and including this period. */
  plan: number;
  /** Cumulative actual, or null for a period with no actual yet. */
  actual: number | null;
  /** plan / total (0..1). */
  planShare: number;
  /** actual / total (0..1), or null. */
  actualShare: number | null;
}

/** Options of sCurvePoints(). */
export interface SCurveOptions {
  /** Field of the period (x axis). @default 'period' */
  periodField?: string;
  /** Field of the plan. @default 'plan' */
  planField?: string;
  /** Field of the actual; empty from the first period without one. @default 'actual' */
  actualField?: string;
  /** The values are already running totals (not per period). @default false */
  cumulative?: boolean;
  /** 100% of the curve, e.g. the contract value. @default the plan's end total */
  total?: number;
}

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * The S-curve of rows in period order: running totals of plan and actual and their share of `total`.
 * The actual line stops at the first period without an actual value (the periods still to come).
 */
export function sCurvePoints(rows: readonly object[] | null | undefined, options: SCurveOptions = {}): { points: SCurvePoint[]; total: number } {
  const { periodField = 'period', planField = 'plan', actualField = 'actual', cumulative = false } = options;
  const list = (Array.isArray(rows) ? rows : []) as readonly Record<string, unknown>[];
  let plan = 0;
  let actual = 0;
  let open = true; // the actual line has not stopped yet
  const raw = list.map((r) => {
    const p = num(r?.[planField]);
    const a = num(r?.[actualField]);
    plan = cumulative ? (p ?? plan) : plan + (p ?? 0);
    if (a === null) open = false;
    else if (open) actual = cumulative ? a : actual + a;
    return { period: String(r?.[periodField] ?? ''), plan, actual: open && a !== null ? actual : null };
  });
  const total = num(options.total) ?? (raw.length ? Math.max(...raw.map((x) => x.plan)) : 0);
  const share = (v: number) => (total > 0 ? v / total : 0);
  return {
    total,
    points: raw.map((x) => ({ ...x, planShare: share(x.plan), actualShare: x.actual === null ? null : share(x.actual) })),
  };
}

/** How the actual stands against the plan at one period. */
export interface SCurveStatus {
  /** Index of the period. */
  index: number;
  period: string;
  planShare: number;
  actualShare: number;
  /** actualShare - planShare: below 0 is behind. */
  gap: number;
  status: 'ahead' | 'behind' | 'onTrack';
}

/**
 * The plan / actual gap at `index`, or at the last period with an actual (null when there is none).
 * Within `tolerance` (a share, 0.01 = one point) counts as on track.
 */
export function sCurveStatus(points: readonly SCurvePoint[], index?: number | null, tolerance = 0.01): SCurveStatus | null {
  let i = index ?? -1;
  if (index === null || index === undefined) for (let k = points.length - 1; k >= 0; k--) if (points[k].actualShare !== null) {
    i = k;
    break;
  }
  const p = points[i];
  if (!p || p.actualShare === null) return null;
  const gap = p.actualShare - p.planShare;
  return { index: i, period: p.period, planShare: p.planShare, actualShare: p.actualShare, gap, status: gap > tolerance ? 'ahead' : gap < -tolerance ? 'behind' : 'onTrack' };
}

/** A Gantt task with an optional weight for the S-curve. */
export interface SCurveTask extends GanttTaskInput {
  /** Share of the whole job (cost, man-hours, ...). @default its length in days */
  weight?: number;
}

/** Options of sCurveFromTasks(). */
export interface SCurveFromTasksOptions {
  /** Length of a period. @default 'week' */
  step?: 'day' | 'week' | 'month';
  /** The day the progress was measured: no actual after its period. @default today */
  today?: Date | string;
  /** Text of a period from its first day. @default 'YYYY-MM-DD' */
  label?: (start: Date) => string;
}

/** One period made by sCurveFromTasks(): per-period plan and actual (sCurvePoints() adds them up). */
export interface SCurveTaskRow {
  /** The period's label. */
  period: string;
  /** The period's first day, 'YYYY-MM-DD'. */
  start: string;
  plan: number;
  /** null for periods after `today`. */
  actual: number | null;
}

const iso = (n: number): string => dayDate(n).toISOString().slice(0, 10);

/**
 * S-curve rows from Gantt tasks: each task's weight spread evenly over its days gives the plan per period.
 * The actual is weight × progress, spread evenly from the task's start to today (or its end, if sooner):
 * tasks only hold their progress now, so the shape before today is an estimate and the last point is exact.
 * Milestones have no length and count only with a weight, all on their day.
 */
export function sCurveFromTasks(tasks: readonly (SCurveTask | null | undefined)[] | null | undefined, options: SCurveFromTasksOptions = {}): SCurveTaskRow[] {
  const { step = 'week', label = (d: Date) => d.toISOString().slice(0, 10) } = options;
  const list = normalizeTasks(tasks).map((t) => ({ ...t, w: num(t.weight) ?? t.days }));
  const work = list.filter((t) => t.w > 0);
  if (!work.length) return [];
  const today = dayNumber(options.today ?? new Date()) ?? dayNumber(new Date())!;
  const first = Math.min(...work.map((t) => t.s));
  const last = Math.max(...work.map((t) => Math.max(t.e, t.s + 1)));
  const startOf = (n: number) => (step === 'month' ? monthStart(n) : step === 'week' ? weekStart(n) : n);
  const nextOf = (n: number) => (step === 'month' ? dayNumber(new Date(Date.UTC(dayDate(n).getUTCFullYear(), dayDate(n).getUTCMonth() + 1, 1)))! : n + (step === 'week' ? 7 : 1));

  // share of [s, e) that falls in [a, b); a 0-day span counts whole in the period holding s
  const part = (s: number, e: number, a: number, b: number) => (e <= s ? (s >= a && s < b ? 1 : 0) : Math.max(0, Math.min(e, b) - Math.max(s, a)) / (e - s));

  const rows: SCurveTaskRow[] = [];
  for (let a = startOf(first); a < last; a = nextOf(a)) {
    const b = nextOf(a);
    let plan = 0;
    let actual = 0;
    for (const t of work) {
      plan += t.w * part(t.s, t.e, a, b);
      const done = t.w * (t.progress ?? 0);
      if (done <= 0) continue;
      // progress on a task that only starts after today still counts by today
      const from = Math.min(t.s, today);
      actual += done * part(from, Math.max(from + 1, Math.min(t.e, today + 1)), a, b);
    }
    rows.push({ period: label(dayDate(a)), start: iso(a), plan, actual: a <= today ? actual : null });
  }
  return rows;
}
