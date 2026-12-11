import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { sCurveFromTasks, sCurvePoints, sCurveStatus } from '@klaveriuzent/essential-ui-core/Chart/sCurve.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

describe('sCurvePoints', () => {
  const rows = [
    { period: 'W1', plan: 10, actual: 8 },
    { period: 'W2', plan: 30, actual: 20 },
    { period: 'W3', plan: 40, actual: null },
    { period: 'W4', plan: 20 },
  ];
  it('adds up per-period values and stops the actual at the first gap', () => {
    const { points, total } = sCurvePoints(rows);
    assert.equal(total, 100);
    assert.deepEqual(points.map((p) => p.plan), [10, 40, 80, 100]);
    assert.deepEqual(points.map((p) => p.actual), [8, 28, null, null]);
    close(points[1].actualShare, 0.28);
    close(points[3].planShare, 1);
  });
  it('takes running totals as they are, and a total of its own', () => {
    const { points, total } = sCurvePoints(
      [
        { m: 'Jan', p: 5, a: 4 },
        { m: 'Feb', p: 25, a: 30 },
      ],
      { periodField: 'm', planField: 'p', actualField: 'a', cumulative: true, total: 50 }
    );
    assert.equal(total, 50);
    assert.deepEqual(points.map((p) => [p.period, p.plan, p.actual]), [['Jan', 5, 4], ['Feb', 25, 30]]);
    close(points[1].actualShare, 0.6);
  });
  it('tells ahead, behind and on track', () => {
    const { points } = sCurvePoints(rows);
    const s = sCurveStatus(points);
    assert.equal(s.index, 1);
    close(s.gap, -0.12);
    assert.equal(s.status, 'behind');
    assert.equal(sCurveStatus(points, 0, 0.05).status, 'onTrack');
    assert.equal(sCurveStatus(sCurvePoints([{ period: 'x', plan: 1, actual: 2 }], { total: 10 }).points).status, 'ahead');
    assert.equal(sCurveStatus(sCurvePoints([{ period: 'x', plan: 1 }]).points), null);
    assert.deepEqual(sCurvePoints(null).points, []);
  });
});

describe('sCurveFromTasks', () => {
  // Monday 2027-01-04 .. Sunday 2027-01-17: two weeks
  const tasks = [
    { name: 'A', start: '2027-01-04', end: '2027-01-10', progress: 100 }, // week 1, 7 days, done
    { name: 'B', start: '2027-01-11', end: '2027-01-17', progress: 0.5, weight: 21 }, // week 2, weight 21, half done
    { name: 'Handover', start: '2027-01-17', milestone: true }, // no weight: ignored
  ];
  it('spreads the plan over the days of each task', () => {
    const rows = sCurveFromTasks(tasks, { today: '2027-01-17' });
    assert.deepEqual(rows.map((r) => r.start), ['2027-01-04', '2027-01-11']);
    assert.deepEqual(rows.map((r) => r.plan), [7, 21]);
    close(rows[0].actual, 7);
    close(rows[1].actual, 10.5);
    const { points } = sCurvePoints(rows);
    close(points[1].actualShare, 17.5 / 28);
  });
  it('has no actual after today, and puts done work before today', () => {
    const rows = sCurveFromTasks(tasks, { today: '2027-01-07' });
    assert.equal(rows[1].actual, null);
    // all of A and B's half are spread up to today, inside week 1
    close(rows[0].actual, 7 + 10.5);
  });
  it('months, labels, weighted milestones', () => {
    const rows = sCurveFromTasks(
      [
        { name: 'X', start: '2027-01-20', end: '2027-02-08', weight: 20 },
        { name: 'Sign', start: '2027-03-01', milestone: true, weight: 5 },
      ],
      { step: 'month', today: '2026-12-01', label: (d) => d.toISOString().slice(0, 7) }
    );
    assert.deepEqual(rows.map((r) => r.period), ['2027-01', '2027-02', '2027-03']);
    close(rows[0].plan, (12 / 20) * 20);
    close(rows[1].plan, 8);
    close(rows[2].plan, 5);
    assert.ok(rows.every((r) => r.actual === null));
    assert.deepEqual(sCurveFromTasks([]), []);
  });
});
