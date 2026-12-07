import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { filterItems, moveKeys, selectionState, splitLists } from '@klaveriuzent/essential-ui-core/Transfer/transferUtils.js';

const data = [
  { key: 'a', title: 'Andi', description: 'Purchasing' },
  { key: 'b', title: 'Budi', description: 'Keuangan' },
  { key: 'c', title: 'Citra', description: 'Gudang', disabled: true },
  { key: 'd', title: 'Dewi', description: 'Purchasing' },
];

describe('transfer', () => {
  it('splits source and target lists', () => {
    const { left, right } = splitLists(data, ['d', 'a']);
    assert.deepEqual(left.map((d) => d.key), ['b', 'c']);
    assert.deepEqual(right.map((d) => d.key), ['d', 'a']);
  });

  it('moves keys right in data order and left by removing', () => {
    assert.deepEqual(moveKeys(['b'], ['d', 'a'], 'right', data), ['b', 'a', 'd']);
    assert.deepEqual(moveKeys(['b', 'a', 'd'], ['a'], 'left', data), ['b', 'd']);
    assert.deepEqual(moveKeys(['a'], ['a'], 'right', data), ['a']);
  });

  it('filters by title or description', () => {
    assert.deepEqual(filterItems(data, 'purch').map((d) => d.key), ['a', 'd']);
    assert.deepEqual(filterItems(data, '  ').length, 4);
    assert.deepEqual(filterItems(data, 'x', (q, item) => item.key === 'b').map((d) => d.key), ['b']);
  });

  it('reports the select-all state, ignoring disabled items', () => {
    assert.equal(selectionState(data, []), 'none');
    assert.equal(selectionState(data, ['a']), 'some');
    assert.equal(selectionState(data, ['a', 'b', 'd']), 'all');
  });
});
