import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pickResponsive } from '../../packages/react/src/lib/breakpoints.ts';
import { getScreens, subscribeScreens } from '../../packages/core/src/breakpoints.ts';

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

describe('subscribeScreens', () => {
  it('watches the media queries only while someone listens', () => {
    // a stand-in window whose width the test sets; each query keeps its own change handlers
    let width = 800;
    const queries = [];
    globalThis.window = {
      matchMedia(media) {
        const min = Number(media.match(/(\d+)px/)[1]);
        const handlers = new Set();
        const mq = {
          get matches() {
            return width >= min;
          },
          addEventListener: (type, fn) => handlers.add(fn),
          removeEventListener: (type, fn) => handlers.delete(fn),
          change: () => handlers.forEach((fn) => fn()),
          handlers,
        };
        queries.push(mq);
        return mq;
      },
    };
    try {
      const watched = () => queries.reduce((n, mq) => n + mq.handlers.size, 0);
      let calls = 0;
      const a = subscribeScreens(() => calls++);
      const b = subscribeScreens(() => calls++);
      assert.equal(watched(), queries.length); // one handler per query, not one per subscriber
      assert.equal(getScreens().md, true);
      width = 1300;
      queries.forEach((mq) => mq.change());
      assert.ok(calls > 0);
      assert.equal(getScreens().xl, true);
      a();
      a(); // a second call changes nothing
      assert.equal(watched(), queries.length);
      b();
      assert.equal(watched(), 0); // the last unsubscribe stops watching
      const c = subscribeScreens(() => {});
      assert.equal(watched(), queries.length);
      c();
      assert.equal(watched(), 0);
    } finally {
      delete globalThis.window;
    }
  });
});
