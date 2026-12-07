import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toNumber } from '@klaveriuzent/essential-ui-core/InputNumber/toNumber.js';

describe('toNumber', () => {
  it('keeps numbers', () => {
    assert.equal(toNumber(5), 5);
    assert.equal(toNumber(0), 0);
    assert.equal(toNumber(-1.5), -1.5);
  });

  it('reads numeric strings, with a dot or a comma', () => {
    assert.equal(toNumber('5'), 5);
    assert.equal(toNumber('2,5'), 2.5);
    assert.equal(toNumber('-0.25'), -0.25);
  });

  it('empty or unreadable values are null', () => {
    for (const v of [null, undefined, '', 'abc', NaN]) assert.equal(toNumber(v), null);
  });
});
