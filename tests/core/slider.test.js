import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decimals, markValues, normalize, onGrid, percentOf, snap, stepFrom } from '@klaveriuzent/essential-ui-core/Slider/sliderUtils.js';

const opts = { min: 0, max: 100, step: 1, marks: [] };

describe('slider math', () => {
  it('counts decimal places', () => {
    assert.equal(decimals(1), 0);
    assert.equal(decimals(0.25), 2);
    assert.equal(decimals(0.1), 1);
  });

  it('reads and sorts mark positions inside min..max', () => {
    assert.deepEqual(markValues({ 100: 'a', 0: 'b', 37: { label: 'c' }, 150: 'out' }, 0, 100), [0, 37, 100]);
    assert.deepEqual(markValues(undefined, 0, 100), []);
  });

  it('snaps to the step grid without float noise', () => {
    assert.equal(onGrid(0.29, { min: 0, max: 1, step: 0.1 }), 0.3);
    assert.equal(onGrid(47, { min: 0, max: 100, step: 10 }), 50);
    // 100 is not on a 0, 30, 60, 90 grid: stay at 90
    assert.equal(onGrid(99, { min: 0, max: 100, step: 30 }), 90);
    assert.equal(onGrid(-5, opts), 0);
  });

  it('also snaps to marks, and only to marks when step is null', () => {
    assert.equal(snap(36, { min: 0, max: 100, step: 10, marks: [37] }), 37);
    assert.equal(snap(60, { min: 0, max: 100, step: null, marks: [0, 25, 100] }), 25);
    assert.equal(snap(12.3, { min: 0, max: 100, step: null, marks: [] }), 12.3);
  });

  it('moves by steps, or to the next mark when step is null', () => {
    assert.equal(stepFrom(50, 1, opts), 51);
    assert.equal(stepFrom(99, 10, opts), 100);
    assert.equal(stepFrom(0, -1, opts), 0);
    const marks = { min: 0, max: 100, step: null, marks: [0, 25, 100] };
    assert.equal(stepFrom(25, 1, marks), 100);
    assert.equal(stepFrom(25, -1, marks), 0);
    assert.equal(stepFrom(100, 1, marks), 100);
  });

  it('places values on the rail as a percentage', () => {
    assert.equal(percentOf(25, 0, 200), 12.5);
    assert.equal(percentOf(500, 0, 200), 100);
    assert.equal(percentOf(5, 5, 5), 0);
  });

  it('normalizes single and range values', () => {
    assert.equal(normalize(null, { min: 10, max: 20 }), 10);
    assert.equal(normalize(15, { min: 10, max: 20 }), 15);
    assert.deepEqual(normalize(null, { range: true, min: 10, max: 20 }), [10, 10]);
    assert.deepEqual(normalize([18, 12], { range: true, min: 10, max: 20 }), [12, 18]);
  });
});
