import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatAmount, formatTyping, positionAfter, significantBefore } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';

describe('formatAmount', () => {
  it('groups thousands the Indonesian way', () => {
    assert.equal(formatAmount(1250000), '1.250.000');
    assert.equal(formatAmount(0), '0');
    assert.equal(formatAmount(-4500), '-4.500');
    assert.equal(formatAmount(null), '');
  });

  it('pads decimals to the precision, with other separators', () => {
    assert.equal(formatAmount(12.5, { precision: 2 }), '12,50');
    assert.equal(formatAmount(1234.5, { precision: 2, group: ',', decimal: '.' }), '1,234.50');
  });
});

describe('formatTyping', () => {
  it('formats digits while typing and ignores other characters', () => {
    assert.deepEqual(formatTyping('1250000'), { text: '1.250.000', value: 1250000 });
    assert.deepEqual(formatTyping('Rp 1.25a0'), { text: '1.250', value: 1250 });
    assert.deepEqual(formatTyping('007'), { text: '7', value: 7 });
  });

  it('empty text means no value', () => {
    assert.deepEqual(formatTyping(''), { text: '', value: null });
  });

  it('keeps a half-typed decimal part when decimals are allowed', () => {
    assert.deepEqual(formatTyping('12,', { precision: 2 }), { text: '12,', value: 12 });
    assert.deepEqual(formatTyping('1234,567', { precision: 2 }), { text: '1.234,56', value: 1234.56 });
    // without precision the comma is just dropped
    assert.deepEqual(formatTyping('12,5'), { text: '125', value: 125 });
  });

  it('negative only when allowed', () => {
    assert.equal(formatTyping('-500').value, 500);
    assert.deepEqual(formatTyping('-500', { allowNegative: true }), { text: '-500', value: -500 });
  });
});

describe('caret helpers', () => {
  it('keeps the caret after the same digit once dots are added', () => {
    // caret after "1250" in "1250000" -> after "1.250" in "1.250.000"
    const n = significantBefore('1250000', 4);
    assert.equal(n, 4);
    assert.equal(positionAfter('1.250.000', n), 5);
  });
});
