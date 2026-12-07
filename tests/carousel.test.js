import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { plan, restPos, swipeDirection, wrap } from '@klaveriuzent/essential-ui-core/Carousel/carouselUtils.js';

describe('carousel math', () => {
  it('wraps indexes', () => {
    assert.equal(wrap(-1, 4), 3);
    assert.equal(wrap(4, 4), 0);
    assert.equal(wrap(2, 4), 2);
    assert.equal(wrap(3, 0), 0);
  });

  it('stops at the ends without looping', () => {
    const at = (current) => ({ current, count: 4, loop: false });
    assert.equal(plan(4, at(3)), null);
    assert.equal(plan(-1, at(0)), null);
    assert.deepEqual(plan(2, at(0)), { index: 2, pos: 2 });
  });

  it('slides onto the copies when looping past an end', () => {
    const at = (current) => ({ current, count: 4, loop: true });
    assert.deepEqual(plan(4, at(3)), { index: 0, pos: 5 });
    assert.deepEqual(plan(-1, at(0)), { index: 3, pos: 0 });
    assert.deepEqual(plan(1, at(0)), { index: 1, pos: 2 });
    assert.equal(restPos(0, true), 1);
    assert.equal(restPos(0, false), 0);
  });

  it('does nothing for the current slide or a single slide', () => {
    assert.equal(plan(2, { current: 2, count: 4, loop: true }), null);
    assert.equal(plan(1, { current: 0, count: 1, loop: true }), null);
  });

  it('decides a swipe from its distance', () => {
    assert.equal(swipeDirection(-80, 600), 1);
    assert.equal(swipeDirection(80, 600), -1);
    assert.equal(swipeDirection(-30, 600), 0);
    // narrow viewport: 15% of 200 = 30px
    assert.equal(swipeDirection(-35, 200), 1);
  });
});
