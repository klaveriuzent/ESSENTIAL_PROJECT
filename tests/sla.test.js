import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { slaState } from '@klaveriuzent/essential-ui-core/SlaBadge/sla.js';

const h = 36e5;
const now = Date.UTC(2026, 11, 3, 10);

describe('slaState', () => {
  it('is ok, then near, then over', () => {
    assert.equal(slaState({ deadline: now + 5 * h, now }).tone, 'ok');
    assert.equal(slaState({ deadline: now + 0.5 * h, now }).tone, 'warn');
    const over = slaState({ deadline: now - 2 * h, now });
    assert.equal(over.tone, 'over');
    assert.equal(over.remaining, -2 * h);
  });
  it('warns by the share of time used when a start is given', () => {
    const s = slaState({ start: now - 6 * h, deadline: now + 2 * h, now });
    assert.equal(s.elapsed, 0.75);
    assert.equal(s.tone, 'warn');
    assert.equal(slaState({ start: now - 6 * h, deadline: now + 2 * h, now, warnAt: 0.9 }).tone, 'ok');
  });
  it('honors warnBefore', () => {
    assert.equal(slaState({ deadline: now + 3 * h, now, warnBefore: 4 * h }).tone, 'warn');
    assert.equal(slaState({ start: now - 10 * h, deadline: now + 1 * h, now, warnBefore: 0.5 * h }).tone, 'ok');
  });
  it('freezes at doneAt', () => {
    const early = slaState({ deadline: now, doneAt: now - 2 * h, now: now + 9 * h });
    assert.deepEqual([early.tone, early.remaining], ['done', 2 * h]);
    assert.equal(slaState({ deadline: now, doneAt: now + h }).tone, 'late');
  });
});
