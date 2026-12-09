import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { matchOverview } from '@klaveriuzent/essential-ui-core/ThreeWayMatch/matchUtils.js';

const pick = ({ status, clear, total }) => ({ status, clear, total });
const ok = { key: 'a', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 100 } };
const pricey = { key: 'b', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 101 } };
const wrong = { key: 'c', po: { qty: 10, price: 100 }, gr: { qty: 10 }, invoice: { qty: 10, price: 150 } };

describe('matchOverview', () => {
  it('gives the worst line status and the lines that are clear', () => {
    assert.deepEqual(pick(matchOverview({ lines: [ok, pricey], tolerance: { pricePercent: 2 } })), { status: 'tolerance', clear: 1, total: 2 });
    assert.deepEqual(pick(matchOverview({ lines: [ok, pricey, wrong], tolerance: { pricePercent: 2 } })), { status: 'mismatch', clear: 1, total: 3 });
  });
  it('counts accepted variances as clear', () => {
    assert.deepEqual(pick(matchOverview({ lines: [ok, wrong], acceptedKeys: ['c'] })), { status: 'accepted', clear: 2, total: 2 });
  });
  it('reports a missing goods receipt', () => {
    assert.equal(matchOverview({ lines: [ok, { ...ok, key: 'd', gr: null }] }).status, 'missing-gr');
  });
  it('uses a given status as is', () => {
    assert.deepEqual(pick(matchOverview({ status: 'match' })), { status: 'match', clear: null, total: null });
  });
  it('treats no lines as a match', () => {
    assert.deepEqual(pick(matchOverview({})), { status: 'match', clear: 0, total: 0 });
  });
});

describe('matchOverview counts', () => {
  it('passes the per-status counts on for the summary text', () => {
    const { counts } = matchOverview({ lines: [ok, wrong] });
    assert.equal(counts.match, 1);
    assert.equal(counts.mismatch, 1);
    assert.equal(matchOverview({ status: 'match' }).counts, null);
  });
});
