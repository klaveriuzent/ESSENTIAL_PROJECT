import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GROUP_DIRECTION, GROUP_HIDDEN_SHIFT, easeInOut, scrollAt } from '@klaveriuzent/essential-ui-core/FloatButton/floatButtonUtils.js';

describe('float button helpers', () => {
  it('eases from 0 to 1 through the middle', () => {
    assert.equal(easeInOut(0), 0);
    assert.equal(easeInOut(1), 1);
    assert.equal(easeInOut(0.5), 0.5);
    assert.ok(easeInOut(0.25) < 0.25);
  });

  it('scrolls back to the top over the duration', () => {
    assert.equal(scrollAt(1000, 0, 400), 1000);
    assert.equal(scrollAt(1000, 200, 400), 500);
    assert.equal(scrollAt(1000, 400, 400), 0);
    assert.equal(scrollAt(1000, 50, 0), 0);
  });

  it('opens group items away from the main button', () => {
    for (const side of ['top', 'bottom', 'left', 'right']) {
      assert.ok(GROUP_DIRECTION[side]);
      assert.ok(GROUP_HIDDEN_SHIFT[side]);
    }
  });
});
