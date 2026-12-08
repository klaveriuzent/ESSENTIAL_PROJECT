import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pickResponsive } from '../packages/react/src/lib/breakpoints.ts';

const screensFor = (width) => ({ xs: true, sm: width >= 576, md: width >= 768, lg: width >= 992, xl: width >= 1200, xxl: width >= 1600 });

describe('pickResponsive', () => {
  it('returns plain values (and arrays) as they are', () => {
    assert.equal(pickResponsive(3, screensFor(1000)), 3);
    assert.deepEqual(pickResponsive([16, 8], screensFor(1000)), [16, 8]);
  });

  it('uses the largest matching breakpoint', () => {
    const value = { xs: 1, md: 2, xl: 4 };
    assert.equal(pickResponsive(value, screensFor(400)), 1);
    assert.equal(pickResponsive(value, screensFor(800)), 2);
    assert.equal(pickResponsive(value, screensFor(1100)), 2);
    assert.equal(pickResponsive(value, screensFor(1300)), 4);
  });

  it('falls back when nothing matches or the value is missing', () => {
    assert.equal(pickResponsive({ lg: 3 }, screensFor(400), 1), 1);
    assert.equal(pickResponsive(undefined, screensFor(400), 0), 0);
  });
});
