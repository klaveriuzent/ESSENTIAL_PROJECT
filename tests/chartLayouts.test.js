import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  bandOf,
  bucketEdges,
  bucketOf,
  calendarCells,
  dayNumber,
  dualTicks,
  formatLocaleNumber,
  formatPercent,
  funnelStages,
  gaugeAngle,
  gaugeBands,
  GAUGE_END,
  GAUGE_START,
  heatGrid,
  rampIndex,
  waterfallBars,
  waterfallDomain,
  weekdayOf,
} from '@klaveriuzent/essential-ui-core/Chart/chartLayouts.js';
import { dependencyPath, ganttRows, headerCells, monthLength, monthStart, normalizeTasks, timeRange, weekStart } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';

describe('number text', () => {
  it('formats in a locale, compact from 10,000', () => {
    assert.equal(formatLocaleNumber(12500.5, 'id-ID'), '12.500,5');
    assert.equal(formatLocaleNumber(1250, 'en-US'), '1,250');
    assert.equal(formatLocaleNumber(1250000, 'en-US', true), '1.3M');
    assert.equal(formatLocaleNumber(null), '');
  });
  it('formats ratios as percent', () => {
    assert.equal(formatPercent(0.785), '79%');
    assert.equal(formatPercent(0.0525), '5.3%');
    assert.equal(formatPercent(null), '');
  });
});

describe('funnel', () => {
  const data = [
    { stage: 'PR', n: 200, last: 180 },
    { stage: 'PO', n: 150, last: 120 },
    { stage: 'GR', n: 120, last: 120 },
    { stage: 'Invoice', n: 0, last: 60 },
  ];
  it('computes share of the first stage and conversion from the previous one', () => {
    const s = funnelStages(data, 'stage', 'n');
    assert.deepEqual(s.map((x) => x.name), ['PR', 'PO', 'GR', 'Invoice']);
    assert.equal(s[0].fromPrev, null);
    assert.equal(s[1].ofFirst, 0.75);
    assert.equal(s[2].fromPrev, 0.8);
    assert.equal(s[3].fromPrev, 0);
  });
  it('carries a comparison series', () => {
    const s = funnelStages(data, 'stage', 'n', 'last');
    assert.equal(s[1].compare, 120);
    assert.equal(s[1].compareFromPrev, 120 / 180);
  });
  it('spreads ramp steps over the stages', () => {
    assert.deepEqual([0, 1, 2, 3].map((i) => rampIndex(i, 4, 7)), [0, 2, 4, 6]);
    assert.equal(rampIndex(0, 1, 7), 0);
  });
});

describe('waterfall', () => {
  const data = [
    { k: 'Budget', v: 500, type: 'total' },
    { k: 'Harga naik', v: 40 },
    { k: 'Negosiasi', v: -25 },
    { k: 'Subtotal', type: 'subtotal' },
    { k: 'Kurs', v: -10 },
    { k: 'Realisasi', type: 'total' },
  ];
  it('runs a sum through changes and totals', () => {
    const bars = waterfallBars(data, 'k', 'v');
    assert.deepEqual(
      bars.map((b) => [b.kind, b.start, b.end]),
      [
        ['total', 0, 500],
        ['rise', 500, 540],
        ['fall', 540, 515],
        ['total', 0, 515],
        ['fall', 515, 505],
        ['total', 0, 505],
      ]
    );
    assert.deepEqual(waterfallDomain(bars), [0, 540]);
  });
  it('can dip below zero', () => {
    const bars = waterfallBars([{ k: 'a', v: 10 }, { k: 'b', v: -30 }], 'k', 'v');
    assert.deepEqual(waterfallDomain(bars), [-20, 10]);
  });
});

describe('gauge', () => {
  it('maps values to a clamped 240° sweep', () => {
    assert.equal(gaugeAngle(0, 0, 100), GAUGE_START);
    assert.equal(gaugeAngle(100, 0, 100), GAUGE_END);
    assert.equal(gaugeAngle(150, 0, 100), GAUGE_END);
    assert.ok(Math.abs(gaugeAngle(50, 0, 100)) < 1e-9);
  });
  it('builds ascending bands that reach max', () => {
    const bands = gaugeBands([{ to: 90, color: 'warning' }, { to: 70, color: 'success' }], 0, 100);
    assert.deepEqual(bands.map((b) => [b.from, b.to, b.color]), [
      [0, 70, 'success'],
      [70, 100, 'warning'],
    ]);
    assert.equal(bandOf(bands, 75).color, 'warning');
    assert.equal(bandOf(bands, -5).color, 'success');
    assert.equal(bandOf([], 5), null);
  });
});

describe('heatmap', () => {
  const rows = [
    { d: 'Sen', h: '08', n: 2 },
    { d: 'Sen', h: '09', n: 5 },
    { d: 'Sel', h: '08', n: 1 },
    { d: 'Sel', h: '08', n: 3 },
  ];
  it('builds a grid with summed duplicates', () => {
    const g = heatGrid(rows, 'h', 'd', 'n');
    assert.deepEqual(g.xs, ['08', '09']);
    assert.deepEqual(g.ys, ['Sen', 'Sel']);
    assert.equal(g.cells.get('08|Sel'), 4);
    assert.deepEqual([g.min, g.max], [2, 5]);
  });
  it('keeps a given category order', () => {
    const g = heatGrid(rows, 'h', 'd', 'n', ['09', '08'], ['Sel', 'Sen', 'Rab']);
    assert.deepEqual(g.xs, ['09', '08']);
    assert.deepEqual(g.ys, ['Sel', 'Sen', 'Rab']);
  });
  it('buckets values evenly with max in the last bucket', () => {
    assert.equal(bucketOf(0, 0, 70, 7), 0);
    assert.equal(bucketOf(70, 0, 70, 7), 6);
    assert.equal(bucketOf(35, 0, 70, 7), 3);
    assert.equal(bucketOf(null, 0, 70, 7), null);
    assert.equal(bucketOf(5, 5, 5, 7), 6);
    assert.deepEqual(bucketEdges(0, 10, 2), [0, 5, 10]);
  });
  it('lays out a calendar by week columns', () => {
    const from = dayNumber('2026-06-01'); // a Monday
    assert.equal(weekdayOf(from), 1);
    const values = new Map([[from + 2, 4]]);
    const cal = calendarCells(values, from, from + 30, 1);
    assert.equal(cal.cells[0].row, 0);
    assert.equal(cal.cells[7].col, 1);
    assert.equal(cal.cells[2].value, 4);
    assert.equal(cal.weeks, 5);
    assert.deepEqual(cal.months.map((m) => m.month), [5, 6]);
  });
});

describe('dual axes', () => {
  it('gives both axes the same number of ticks', () => {
    const { left, right } = dualTicks([0, 870_000_000], [0, 42]);
    assert.equal(left.length, right.length);
    assert.equal(right[0], 0);
    assert.ok(right[right.length - 1] >= 42);
    const r2 = dualTicks([0, 100], [-5, 12]);
    assert.ok(r2.right[0] <= -5 && r2.right[r2.right.length - 1] >= 12);
  });
});

describe('gantt dates', () => {
  it('reads day numbers and week / month starts', () => {
    const d = dayNumber('2026-12-03'); // Thursday
    assert.equal(dayNumber(new Date(2026, 11, 3)), d);
    assert.equal(weekStart(d), dayNumber('2026-11-30'));
    assert.equal(monthStart(d), dayNumber('2026-12-01'));
    assert.equal(monthLength(dayNumber('2027-02-10')), 28);
  });
  it('normalizes tasks with inclusive ends and milestones', () => {
    const [a, m, p] = normalizeTasks([
      { id: 'a', start: '2026-12-01', end: '2026-12-03', progress: 50 },
      { id: 'm', start: '2026-12-05', milestone: true },
      { id: 'x', start: 'bad' },
      { id: 'p', start: '2026-12-02', end: '2026-12-02', progress: 0.25 },
    ]);
    assert.equal(a.days, 3);
    assert.equal(a.progress, 0.5);
    assert.equal(m.days, 0);
    assert.ok(m.milestone);
    assert.equal(p.days, 1);
    assert.equal(p.progress, 0.25);
  });
  it('pads and aligns the visible range', () => {
    const tasks = normalizeTasks([{ start: '2026-12-03', end: '2026-12-10' }]);
    const [from, to] = timeRange(tasks, 'day');
    assert.equal(from, dayNumber('2026-11-30'));
    assert.equal(to, dayNumber('2026-12-18'));
    const [mf] = timeRange(tasks, 'month');
    assert.equal(mf, dayNumber('2026-12-01'));
  });
  it('builds header cells per zoom', () => {
    const from = dayNumber('2026-11-30');
    const day = headerCells(from, from + 7, 'day');
    assert.equal(day.bottom.length, 7);
    assert.equal(day.top.length, 2); // Nov 30 + Dec
    assert.ok(day.bottom[5].weekend);
    const week = headerCells(from, from + 28, 'week');
    assert.equal(week.bottom.length, 4);
  });
  it('groups rows with summaries and collapsing', () => {
    const tasks = normalizeTasks([
      { id: 1, start: '2026-12-01', end: '2026-12-04', group: 'A', progress: 1 },
      { id: 2, start: '2026-12-05', end: '2026-12-08', group: 'A', progress: 0 },
      { id: 3, start: '2026-12-01', end: '2026-12-01' },
    ]);
    const rows = ganttRows(tasks);
    assert.deepEqual(rows.map((r) => r.type), ['task', 'group', 'task', 'task']);
    assert.equal(rows[1].progress, 0.5);
    assert.equal(rows[1].e - rows[1].s, 8);
    assert.equal(ganttRows(tasks, new Set(['A'])).length, 2);
  });
  it('draws dependency elbows forward and around', () => {
    assert.equal(dependencyPath(10, 5, 60, 41, 36), 'M10 5H18V41H59');
    assert.ok(dependencyPath(50, 5, 40, 41, 36).includes('V23'));
  });
});
