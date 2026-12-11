import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { clearDraft, draftStorageKey, draftValues, readDraft, sameDraftValues, writeDraft } from '@klaveriuzent/essential-ui-core/Form/draft.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};

describe('form drafts', () => {
  it('keeps plain data only and skips excluded fields', () => {
    const file = typeof Blob === 'undefined' ? null : new Blob(['x']);
    const out = draftValues({ a: 'x', n: 2, d: new Date(Date.UTC(2026, 0, 2)), fn: () => 1, nested: { list: [1, { b: true }] }, pin: '1234', file }, ['pin']);
    assert.deepEqual(out, { a: 'x', n: 2, d: '2026-01-02T00:00:00.000Z', nested: { list: [1, { b: true }] }, ...(file ? {} : { file: null }) });
  });

  it('writes, reads, and drops old or broken drafts', () => {
    const s = memory();
    assert.equal(writeDraft(s, 'pr', { item: 'Pompa' }, { now: 1000 }), 1000);
    assert.deepEqual(readDraft(s, 'pr', { now: 2000 }), { values: { item: 'Pompa' }, savedAt: 1000 });
    assert.equal(readDraft(s, 'pr', { now: 1000 + 8 * 864e5 }), null);
    assert.equal(s.m.has(draftStorageKey('pr')), false);
    s.setItem(draftStorageKey('x'), '{broken');
    assert.equal(readDraft(s, 'x'), null);
    writeDraft(s, 'y', { a: 1 });
    clearDraft(s, 'y');
    assert.equal(readDraft(s, 'y'), null);
    assert.equal(readDraft(null, 'y'), null);
  });

  it('a full or blocked storage does not throw', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    assert.equal(writeDraft(full, 'k', { a: 1 }), null);
  });

  it('compares values ignoring empty fields and key order', () => {
    assert.equal(sameDraftValues({ a: 1, b: '' }, { a: 1 }), true);
    assert.equal(sameDraftValues({ b: 2, a: 1 }, { a: 1, b: 2 }), true);
    assert.equal(sameDraftValues({ a: 1 }, { a: 2 }), false);
    assert.equal(sameDraftValues({}, undefined), true);
  });
});
