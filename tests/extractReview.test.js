import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { acceptAbove, boxStyle, confidenceLevel, countDecisions, parseEdited, pendingAbove, resultValues } from '@klaveriuzent/essential-ui-core/ExtractReview/extractReviewUtils.js';

const FIELDS = [
  { key: 'vendor', value: 'PT Alfa', confidence: 0.97 },
  { key: 'total', value: 166000000, confidence: 0.9 },
  { key: 'date', value: '2026-12-01', confidence: 0.7 },
  { key: 'npwp', value: '01.234', confidence: 0.4 },
];

describe('extract review', () => {
  it('grades confidence', () => {
    assert.equal(confidenceLevel(0.9), 'high');
    assert.equal(confidenceLevel(0.7), 'medium');
    assert.equal(confidenceLevel(0.3), 'low');
    assert.equal(confidenceLevel(undefined), 'low');
  });

  it('accepts pending fields above a threshold and keeps earlier decisions', () => {
    const d = acceptAbove(FIELDS, { total: { status: 'rejected' } }, 0.85);
    assert.deepEqual(d, { total: { status: 'rejected' }, vendor: { status: 'accepted' } });
    assert.equal(pendingAbove(FIELDS, {}, 0.85), 2);
    assert.equal(pendingAbove(FIELDS, d, 0.85), 0);
  });

  it('counts decisions and builds the result values', () => {
    const d = { vendor: { status: 'accepted' }, date: { status: 'edited', value: '2026-12-02' }, npwp: { status: 'rejected' } };
    assert.deepEqual(countDecisions(FIELDS, d), { total: 4, pending: 1, accepted: 1, edited: 1, rejected: 1, reviewed: 3 });
    assert.deepEqual(resultValues(FIELDS, d), { vendor: 'PT Alfa', date: '2026-12-02' });
  });

  it('positions boxes in percent, clamped to the page', () => {
    assert.deepEqual(boxStyle({ x: 10, y: 20, w: 30, h: 5 }), { left: '10%', top: '20%', width: '30%', height: '5%' });
    assert.deepEqual(boxStyle({ x: 90, y: -5, w: 30, h: 10 }), { left: '90%', top: '0%', width: '10%', height: '10%' });
    assert.equal(boxStyle(null), null);
  });

  it('reads edited numbers in both separator styles', () => {
    assert.equal(parseEdited('Rp 1.250.000', 'money'), 1250000);
    assert.equal(parseEdited('1,250,000', 'number'), 1250000);
    assert.equal(parseEdited('12,5', 'number'), 12.5);
    assert.equal(parseEdited(' PT X ', 'text'), 'PT X');
  });
});
