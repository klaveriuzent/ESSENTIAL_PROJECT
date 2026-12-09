import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cleanChars, fillFrom, toCells, toValue } from '@klaveriuzent/essential-ui-core/InputOTP/otpUtils.js';

describe('otp', () => {
  it('keeps only the allowed characters', () => {
    assert.deepEqual(cleanChars('12 3-4a', 'numeric'), ['1', '2', '3', '4']);
    assert.deepEqual(cleanChars('ab-12', 'alphanumeric', (c) => c.toUpperCase()), ['A', 'B', '1', '2']);
    assert.deepEqual(cleanChars('a1b', 'alphabetic'), ['a', 'b']);
    assert.deepEqual(cleanChars(null), []);
  });

  it('splits a value into boxes and back', () => {
    assert.deepEqual(toCells('123', 6), ['1', '2', '3', '', '', '']);
    assert.deepEqual(toCells('12345678', 4), ['1', '2', '3', '4']);
    assert.equal(toValue(['1', '2', '', '4']), '12');
    assert.equal(toValue(['1', '2', '3']), '123');
  });

  it('fills from a box and says where to go next', () => {
    const empty = toCells('', 6);
    assert.deepEqual(fillFrom(empty, 0, ['4', '8']), { cells: ['4', '8', '', '', '', ''], focus: 2 });
    // a paste longer than the boxes stops at the last box
    const full = fillFrom(empty, 2, [...'98765']);
    assert.deepEqual(full.cells, ['', '', '9', '8', '7', '6']);
    assert.equal(full.focus, 5);
  });
});
