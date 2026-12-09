import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  arcPath,
  barPath,
  colorAt,
  cumulate,
  extent,
  formatNumber,
  groupSeries,
  hbarPath,
  labelStep,
  linePath,
  niceTicks,
  pieSlices,
  segmentsOf,
  stackSegments,
  stackValues,
  toNumber,
  truncate,
} from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';

describe('groupSeries', () => {
  const rows = [
    { m: 'Jan', d: 'A', v: 1 },
    { m: 'Jan', d: 'B', v: 2 },
    { m: 'Feb', d: 'A', v: '3' },
    { m: 'Feb', d: 'A', v: 4 },
    { m: null, d: 'A', v: 9 },
  ];

  it('keeps first-seen order, sums duplicates, and leaves gaps as null', () => {
    assert.deepEqual(groupSeries(rows, 'm', 'v', 'd'), {
      categories: ['Jan', 'Feb'],
      series: [
        { name: 'A', values: [1, 7] },
        { name: 'B', values: [2, null] },
      ],
    });
  });

  it('without colorField there is one series named after yField', () => {
    const { series } = groupSeries(rows, 'm', 'v');
    assert.deepEqual(series, [{ name: 'v', values: [3, 7] }]);
  });

  it('copes with missing data', () => {
    assert.deepEqual(groupSeries(undefined, 'm', 'v'), { categories: [], series: [] });
  });

  it('toNumber accepts numbers and numeric strings only', () => {
    assert.equal(toNumber('12.5'), 12.5);
    assert.equal(toNumber(''), null);
    assert.equal(toNumber('abc'), null);
    assert.equal(toNumber(Infinity), null);
  });
});

describe('niceTicks', () => {
  it('picks round steps that cover the range', () => {
    assert.deepEqual(niceTicks(0, 87), [0, 25, 50, 75, 100]);
    assert.deepEqual(niceTicks(0, 72), [0, 20, 40, 60, 80]);
    assert.deepEqual(niceTicks(-30, 70), [-50, -25, 0, 25, 50, 75]);
  });

  it('handles decimals without floating-point noise', () => {
    assert.deepEqual(niceTicks(0, 0.7), [0, 0.2, 0.4, 0.6, 0.8]);
  });

  it('handles a flat range', () => {
    assert.deepEqual(niceTicks(0, 0), [0, 0.25, 0.5, 0.75, 1]);
  });
});

describe('formatNumber', () => {
  it('groups thousands, and compacts from 10,000 when asked', () => {
    assert.equal(formatNumber(12500), '12,500');
    assert.equal(formatNumber(12500, true), '12.5K');
    assert.equal(formatNumber(9000, true), '9,000');
    assert.equal(formatNumber(null), '');
  });
});

describe('stackValues / extent', () => {
  it('stacks positives upward and negatives downward from 0', () => {
    assert.deepEqual(
      stackValues([
        [2, -1],
        [3, -2],
        [null, 4],
      ]),
      [
        [[0, 2], [-1, 0]],
        [[2, 5], [-3, -1]],
        [null, [0, 4]],
      ]
    );
  });

  it('extent always includes 0', () => {
    assert.deepEqual(extent([5, 9, null]), [0, 9]);
    assert.deepEqual(extent([-4, 2]), [-4, 2]);
  });
});

describe('layout helpers', () => {
  it('labelStep skips labels only when they would overlap', () => {
    assert.equal(labelStep(6, 600, 30), 1);
    assert.equal(labelStep(30, 300, 30), 5);
  });

  it('segmentsOf splits runs at missing values', () => {
    assert.deepEqual(segmentsOf([1, null, 3, 4, null]), [[0], [2, 3]]);
  });

  it('colorAt uses the theme palette unless colors are given', () => {
    assert.equal(colorAt(0), 'var(--color-chart-1)');
    assert.equal(colorAt(2, ['#111', '#222']), '#111');
    assert.equal(colorAt(5, '#abc'), '#abc');
  });
});

describe('SVG paths', () => {
  it('a straight line goes through every point', () => {
    assert.equal(linePath([[0, 0], [10, 5], [20, 0]]), 'M0 0L10 5L20 0');
  });

  it('a smooth line keeps flat at a peak (no overshoot)', () => {
    const d = linePath([[0, 10], [10, 0], [20, 10]], true);
    // the control points around the peak at (10, 0) stay at y = 0
    assert.match(d, /C[\d.]+ [\d.]+ 6\.67 0 10 0C13\.33 0 /);
  });

  it('a column rounds only its value end', () => {
    assert.equal(barPath(0, 0, 10, 20, 4), 'M0 20v-16a4 4 0 0 1 4 -4h2a4 4 0 0 1 4 4v16Z');
    assert.equal(barPath(0, 0, 10, 20, 0), 'M0 0h10v20h-10Z');
  });

  it('pie slices start at 12 o\'clock and skip empty values', () => {
    const { total, slices } = pieSlices([1, 0, 3]);
    assert.equal(total, 4);
    assert.deepEqual(slices.map((s) => [s.index, s.percent]), [[0, 0.25], [2, 0.75]]);
    assert.equal(slices[0].startAngle, 0);
    assert.ok(Math.abs(slices[1].endAngle - Math.PI * 2) < 1e-9);
  });

  it('a single 100% slice still draws a full circle (and ring for a donut)', () => {
    assert.equal((arcPath(0, 0, 10, 0, 0, Math.PI * 2).match(/A/g) ?? []).length, 2);
    assert.equal((arcPath(0, 0, 10, 5, 0, Math.PI * 2).match(/A/g) ?? []).length, 4);
  });
});

describe('stacking and horizontal bars', () => {
  it('stackSegments marks the outermost segment and the one on the baseline', () => {
    const [a, b] = stackSegments([
      [2, -1],
      [3, -2],
    ]);
    assert.deepEqual(a[0], { lo: 0, hi: 2, negative: false, atBaseline: true, outermost: false });
    assert.deepEqual(b[0], { lo: 2, hi: 5, negative: false, atBaseline: false, outermost: true });
    assert.deepEqual(b[1], { lo: -3, hi: -1, negative: true, atBaseline: false, outermost: true });
  });

  it('cumulate stacks area tops, counting missing values as 0', () => {
    assert.deepEqual(cumulate([[1, 2], [3, null]]), [[1, 2], [4, 2]]);
  });

  it('a horizontal bar rounds only its value end', () => {
    assert.equal(hbarPath(0, 0, 20, 10, 4), 'M0 0h16a4 4 0 0 1 4 4v2a4 4 0 0 1 -4 4h-16Z');
    assert.equal(hbarPath(0, 0, 20, 10, 4, true), 'M20 0v10h-16a4 4 0 0 1 -4 -4v-2a4 4 0 0 1 4 -4Z');
  });

  it('truncate cuts long labels with an ellipsis', () => {
    assert.equal(truncate('PT Alfa', 100), 'PT Alfa');
    assert.equal(truncate('PT Delta Supply Indonesia', 60), 'PT Delta…');
  });
});
