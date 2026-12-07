import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { acceptsOnTab, completionOf, percent, remaining } from '@klaveriuzent/essential-ui-core/AISuggestion/aiSuggestionUtils.js';

const tab = (extra = {}) => ({ key: 'Tab', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra });

describe('AI suggestion helpers', () => {
  it('formats confidence', () => {
    assert.equal(percent(0.924), '92%');
    assert.equal(percent(undefined), null);
  });

  it('takes the suggestion on plain Tab when the field is empty or a prefix', () => {
    assert.equal(acceptsOnTab(tab(), '', 'PT Alfa'), true);
    assert.equal(acceptsOnTab(tab(), 'pt al', 'PT Alfa'), true);
    assert.equal(acceptsOnTab(tab(), 'CV Foxtrot', 'PT Alfa'), false);
    assert.equal(acceptsOnTab(tab(), 'PT Alfa', 'PT Alfa'), false);
    assert.equal(acceptsOnTab(tab({ shiftKey: true }), '', 'PT Alfa'), false);
    assert.equal(acceptsOnTab({ key: 'Enter' }, '', 'PT Alfa'), false);
  });

  it('completes the typed start', () => {
    assert.equal(completionOf('PT Al', 'PT Alfa'), 'fa');
    assert.equal(completionOf('', 'PT Alfa'), '');
    assert.equal(completionOf('CV', 'PT Alfa'), '');
  });

  it('lists the undecided items', () => {
    const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
    assert.deepEqual(remaining(items, { b: 'accepted' }).map((i) => i.key), ['a', 'c']);
  });
});
