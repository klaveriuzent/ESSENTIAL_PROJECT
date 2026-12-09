import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { alignedAxis, axisDomain, axisOptions, clampTo, niceStep, scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { extent, niceTicks } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';

describe('axisOptions', () => {
  it('defaults to zero and nice, ignores non-numbers', () => {
    assert.deepEqual(axisOptions(), { min: null, max: null, zero: true, nice: true });
    assert.deepEqual(axisOptions({ min: '5', max: NaN, zero: false, nice: false }), { min: null, max: null, zero: false, nice: false });
    assert.deepEqual(axisOptions({ min: 0, max: 100 }), { min: 0, max: 100, zero: true, nice: true });
  });
});

describe('niceStep', () => {
  it('rounds to 1, 2, 2.5, 5 times a power of ten', () => {
    assert.equal(niceStep(0.925), 1);
    assert.equal(niceStep(1.75), 2);
    assert.equal(niceStep(21.75), 25);
    assert.equal(niceStep(330), 500);
    assert.equal(niceStep(0), 1);
  });
});

describe('valueAxis', () => {
  it('keeps the old default: same ticks as niceTicks over the extent with 0', () => {
    const cases = [[0, 87], [12, 87], [-3, 87], [-40, -5], [0.2, 0.9], [1200, 98000], [5, 5], []];
    for (const values of cases) {
      const [lo, hi] = extent(values);
      const axis = valueAxis(values);
      assert.deepEqual(axis.ticks, niceTicks(lo, hi), String(values));
      assert.equal(axis.min, axis.ticks[0]);
      assert.equal(axis.max, axis.ticks[axis.ticks.length - 1]);
    }
  });

  it('zero: false fits a narrow band with nice ticks above 0', () => {
    assert.deepEqual(valueAxis([93.2, 95.1, 96.8], { zero: false }), { min: 93, max: 97, ticks: [93, 94, 95, 96, 97], step: 1 });
    assert.deepEqual(valueAxis([15520, 15890], { zero: false }).ticks, [15500, 15600, 15700, 15800, 15900]);
    assert.deepEqual(valueAxis([1.0812, 1.0934], { zero: false }).ticks, [1.08, 1.085, 1.09, 1.095]);
    // negative bands work the same way
    assert.deepEqual(valueAxis([-12.4, -8.1], { zero: false }).ticks, [-14, -12, -10, -8]);
  });

  it('nice: false keeps the data ends; ticks stay round and inside', () => {
    const a = valueAxis([93.2, 96.8], { zero: false, nice: false });
    assert.equal(a.min, 93.2);
    assert.equal(a.max, 96.8);
    assert.deepEqual(a.ticks, [94, 95, 96]);
  });

  it('a set min / max is exact and wins over zero and the data', () => {
    const a = valueAxis([93.2, 96.8], { min: 90, max: 100 });
    assert.equal(a.min, 90);
    assert.equal(a.max, 100);
    assert.deepEqual(a.ticks, [90, 92.5, 95, 97.5, 100]);
    const b = valueAxis([93.2, 96.8], { zero: false, max: 100 });
    assert.equal(b.max, 100);
    assert.equal(b.min, 92); // the data end is still rounded
    // data outside a set range does not move it (the chart clips those values)
    const c = valueAxis([80, 120], { min: 90, max: 100 });
    assert.deepEqual([c.min, c.max], [90, 100]);
  });

  it('a non-round set min still gets round ticks', () => {
    const a = valueAxis([93.2, 96.8], { min: 93.3, max: 97 });
    assert.equal(a.min, 93.3);
    assert.ok(a.ticks.every((t) => t >= 93.3 && t <= 97));
    assert.deepEqual(a.ticks, [94, 95, 96, 97]);
  });

  it('opens a band around a single value', () => {
    const a = valueAxis([95, 95], { zero: false });
    assert.ok(a.min < 95 && a.max > 95);
    const b = valueAxis([95], { zero: false, max: 95 });
    assert.equal(b.max, 95);
    assert.ok(b.min < 95);
    const c = valueAxis([1], { min: 4, max: 4 });
    assert.ok(c.max > c.min);
  });

  it('swaps min > max', () => {
    const a = valueAxis([5], { min: 10, max: 0 });
    assert.deepEqual([a.min, a.max], [0, 10]);
  });

  it('baseline (bar lengths) always keeps 0: zero is ignored, min / max only widen', () => {
    assert.deepEqual(valueAxis([50, 87], { zero: false }, { baseline: true }).ticks, [0, 25, 50, 75, 100]);
    const a = valueAxis([50, 87], { min: 60 }, { baseline: true });
    assert.equal(a.min, 0);
    const b = valueAxis([50, 87], { max: 200 }, { baseline: true });
    assert.deepEqual([b.min, b.max], [0, 200]);
    const c = valueAxis([-20, 87], { min: -50, max: 50 }, { baseline: true });
    assert.deepEqual([c.min, c.max], [-50, 50]); // max 50 is above 0, so it stays; 87 is clipped
  });

  it('skips nulls and non-finite values', () => {
    assert.deepEqual(valueAxis([null, 94, undefined, NaN, 96], { zero: false }).ticks, [94, 94.5, 95, 95.5, 96]);
  });
});

describe('axisDomain', () => {
  it('reports which ends are fixed', () => {
    const d = axisDomain([93, 97], { min: 90, zero: false });
    assert.deepEqual([d.lo, d.hi, d.fixedLo, d.fixedHi], [90, 97, true, false]);
    // a min above 0 on a bar axis is not used, so it is not fixed either
    const e = axisDomain([93, 97], { min: 90 }, { baseline: true });
    assert.deepEqual([e.lo, e.fixedLo], [0, false]);
  });
});

describe('scaleOf / clampTo', () => {
  it('maps min..max onto pixels without clamping', () => {
    const axis = { min: 90, max: 100 };
    const y = scaleOf(axis, 200, 0); // svg y grows downward
    assert.equal(y(90), 200);
    assert.equal(y(100), 0);
    assert.equal(y(95), 100);
    assert.equal(y(80), 400); // outside: drawn beyond the plot and clipped there
    assert.equal(clampTo(axis, 0), 90);
    assert.equal(clampTo(axis, 120), 100);
    assert.equal(clampTo(axis, 93), 93);
  });
});

describe('alignedAxis (DualAxes right axis)', () => {
  it('starts at 0 by default and reaches the data in count ticks', () => {
    assert.deepEqual(alignedAxis([38, 63], {}, 5).ticks, [0, 20, 40, 60, 80]);
    assert.deepEqual(alignedAxis([-10, 63], {}, 5).ticks, [-25, 0, 25, 50, 75]);
  });

  it('zero: false starts near the data', () => {
    const a = alignedAxis([92.5, 97.1], { zero: false }, 5);
    assert.equal(a.ticks.length, 5);
    assert.ok(a.min <= 92.5 && a.max >= 97.1 && a.min > 0);
    assert.deepEqual(a.ticks, [92, 94, 96, 98, 100]);
  });

  it('a set min is the exact start; nice: false makes both ends exact', () => {
    const a = alignedAxis([92.5, 97.1], { min: 90 }, 5);
    assert.equal(a.min, 90);
    assert.ok(a.max >= 97.1);
    const b = alignedAxis([92.5, 97.1], { min: 90, max: 100, nice: false }, 6);
    assert.deepEqual(b.ticks, [90, 92, 94, 96, 98, 100]);
  });

  it('always returns count ticks', () => {
    for (const n of [2, 3, 5, 7]) assert.equal(alignedAxis([3, 1234], {}, n).ticks.length, n);
  });
});
