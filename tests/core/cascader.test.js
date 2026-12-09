import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { columnsOf, findPath, flattenPaths, hasChildren, pathText, searchPaths } from '@klaveriuzent/essential-ui-core/Cascader/cascaderUtils.js';

const options = [
  {
    value: 'sim',
    label: 'PT Alfa',
    children: [
      { value: 'mdn', label: 'Plant Medan', children: [{ value: 'g1', label: 'Gudang 1' }, { value: 'g2', label: 'Gudang 2', disabled: true }] },
      { value: 'jkt', label: 'Plant Jakarta' },
    ],
  },
  { value: 'aman', label: 'CV Foxtrot', isLeaf: false },
];

describe('cascader helpers', () => {
  it('finds the options along a path', () => {
    assert.deepEqual(findPath(options, ['sim', 'mdn', 'g1']).map((o) => o.label), ['PT Alfa', 'Plant Medan', 'Gudang 1']);
    assert.deepEqual(findPath(options, ['sim', 'nope']).map((o) => o.value), ['sim']);
    assert.deepEqual(findPath(options, undefined), []);
  });

  it('builds the visible columns from the expanded path', () => {
    assert.equal(columnsOf(options, []).length, 1);
    assert.equal(columnsOf(options, ['sim']).length, 2);
    assert.equal(columnsOf(options, ['sim', 'mdn']).length, 3);
    assert.equal(columnsOf(options, ['sim', 'jkt']).length, 2);
  });

  it('knows which options have a level below', () => {
    assert.equal(hasChildren(options[0]), true);
    assert.equal(hasChildren(options[1]), true);
    assert.equal(hasChildren({ value: 'x' }), false);
  });

  it('lists the pickable paths', () => {
    assert.deepEqual(flattenPaths(options).map((p) => pathText(p)), ['PT Alfa / Plant Medan / Gudang 1', 'PT Alfa / Plant Medan / Gudang 2', 'PT Alfa / Plant Jakarta', 'CV Foxtrot']);
    assert.equal(flattenPaths(options, { changeOnSelect: true }).length, 6);
  });

  it('searches the full path text', () => {
    const r = searchPaths(options, 'medan');
    assert.deepEqual(r.map((x) => [x.text, x.disabled]), [
      ['PT Alfa / Plant Medan / Gudang 1', false],
      ['PT Alfa / Plant Medan / Gudang 2', true],
    ]);
    assert.equal(searchPaths(options, '  ').length, 0);
    assert.equal(searchPaths(options, 'gudang', { limit: 1 }).length, 1);
  });
});
