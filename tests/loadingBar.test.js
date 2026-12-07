import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CEILING, START, trickle } from '@klaveriuzent/essential-ui-core/LoadingBar/loadingBar.js';

describe('LoadingBar trickle', () => {
  it('moves fast at first, then slower', () => {
    assert.equal(trickle(START), START + 10);
    assert.equal(trickle(30), 34);
    assert.equal(trickle(60), 62);
    assert.equal(trickle(85), 85.5);
  });

  it('never reaches the end while still loading', () => {
    let p = START;
    for (let i = 0; i < 1000; i++) p = trickle(p);
    assert.equal(p, CEILING);
    assert.ok(CEILING < 100);
  });
});
