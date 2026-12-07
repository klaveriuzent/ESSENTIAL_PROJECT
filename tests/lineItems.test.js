import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { amountOf, newLineKey, totals } from '@klaveriuzent/essential-ui-core/LineItems/lineItems.js';

describe('LineItems totals', () => {
  const rows = [
    { qty: 10, price: 185000 },
    { qty: 2, price: 1250000 },
    { qty: null, price: 50000 },
  ];

  it('amount = qty x price, missing values count as 0', () => {
    assert.equal(amountOf(rows[0]), 1850000);
    assert.equal(amountOf(rows[2]), 0);
  });

  it('subtotal, PPN 11% and total', () => {
    assert.deepEqual(totals(rows, { taxRate: 0.11 }), { subtotal: 4350000, discount: 0, tax: 478500, total: 4828500 });
  });

  it('discount (amount or percent) is taken off before tax', () => {
    assert.deepEqual(totals(rows, { taxRate: 0.11, discount: 350000 }), { subtotal: 4350000, discount: 350000, tax: 440000, total: 4440000 });
    assert.equal(totals(rows, { discount: 0.1, discountType: 'percent' }).discount, 435000);
    // never more than the subtotal
    assert.equal(totals(rows, { discount: 9e9 }).total, 0);
  });

  it('rounds to the precision', () => {
    // 3 x 0.33 = 0.99; tax 0.1089 -> 0.11; total 1.10
    assert.equal(totals([{ qty: 3, price: 0.33 }], { taxRate: 0.11, precision: 2 }).total, 1.1);
  });

  it('new keys are unique', () => {
    assert.notEqual(newLineKey(), newLineKey());
  });
});
