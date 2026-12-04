import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { acceptsOnTab, completionOf, percent, remaining } from '../src/components/AISuggestion/aiSuggestionUtils.js';

const tab = (extra = {}) => ({ key: 'Tab', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra });

describe('AI suggestion helpers', () => {
  it('formats confidence', () => {
    assert.equal(percent(0.924), '92%');
    assert.equal(percent(undefined), null);
  });

  it('takes the suggestion on plain Tab when the field is empty or a prefix', () => {
    assert.equal(acceptsOnTab(tab(), '', 'PT Sinar'), true);
    assert.equal(acceptsOnTab(tab(), 'pt si', 'PT Sinar'), true);
    assert.equal(acceptsOnTab(tab(), 'CV Aman', 'PT Sinar'), false);
    assert.equal(acceptsOnTab(tab(), 'PT Sinar', 'PT Sinar'), false);
    assert.equal(acceptsOnTab(tab({ shiftKey: true }), '', 'PT Sinar'), false);
    assert.equal(acceptsOnTab({ key: 'Enter' }, '', 'PT Sinar'), false);
  });

  it('completes the typed start', () => {
    assert.equal(completionOf('PT Si', 'PT Sinar'), 'nar');
    assert.equal(completionOf('', 'PT Sinar'), '');
    assert.equal(completionOf('CV', 'PT Sinar'), '');
  });

  it('lists the undecided items', () => {
    const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
    assert.deepEqual(remaining(items, { b: 'accepted' }).map((i) => i.key), ['a', 'c']);
  });
});
