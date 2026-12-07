import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { defaultFilter, filterOptions, nextEnabled, normalizeOptions, splitMatch } from '@klaveriuzent/essential-ui-core/AutoComplete/autoCompleteUtils.js';

describe('autocomplete helpers', () => {
  it('normalizes string and object options', () => {
    assert.deepEqual(normalizeOptions(['A', { value: 'b' }, { value: 'c', label: 'C' }]), [
      { value: 'A', label: 'A' },
      { value: 'b', label: 'b' },
      { value: 'c', label: 'C' },
    ]);
  });

  it('filters by label, ignoring case', () => {
    const opts = normalizeOptions(['PT Alfa Komputer', 'CV Foxtrot', 'PT Charlie Stationery']);
    assert.deepEqual(filterOptions(opts, 'pt', true).map((o) => o.value), ['PT Alfa Komputer', 'PT Charlie Stationery']);
    assert.equal(filterOptions(opts, 'xyz', false).length, 3);
    assert.equal(filterOptions(opts, 'aman', (input, o) => o.value.startsWith('CV')).length, 1);
    assert.equal(defaultFilter('', opts[0]), true);
  });

  it('splits text around every match', () => {
    assert.deepEqual(splitMatch('Baja ringan baja', 'BAJA'), [
      { text: 'Baja', match: true },
      { text: ' ringan ', match: false },
      { text: 'baja', match: true },
    ]);
    assert.deepEqual(splitMatch('abc', ''), [{ text: 'abc', match: false }]);
    assert.deepEqual(splitMatch('abc', 'x'), [{ text: 'abc', match: false }]);
  });

  it('skips disabled options when moving', () => {
    const list = [{}, { disabled: true }, {}];
    assert.equal(nextEnabled(list, 0, 1), 2);
    assert.equal(nextEnabled(list, 2, 1), 0);
    assert.equal(nextEnabled(list, -1, 1), 0);
    assert.equal(nextEnabled([{ disabled: true }], 0, 1), -1);
    assert.equal(nextEnabled([], 0, 1), -1);
  });
});
