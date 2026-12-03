import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { itemsOf, moveItem, positionOf } from '../src/components/KanbanBoard/kanban.js';

const items = [
  { key: 'a', column: 'todo' },
  { key: 'b', column: 'todo' },
  { key: 'c', column: 'done' },
  { key: 'd', column: 'todo' },
];
const keys = (list, col) => itemsOf(list, col).map((it) => it.key);

describe('moveItem', () => {
  it('moves to another column at an index', () => {
    const next = moveItem(items, 'b', 'done', 0);
    assert.deepEqual(keys(next, 'done'), ['b', 'c']);
    assert.deepEqual(keys(next, 'todo'), ['a', 'd']);
  });
  it('appends when the index is past the end', () => {
    assert.deepEqual(keys(moveItem(items, 'a', 'done', 9), 'done'), ['c', 'a']);
  });
  it('reorders inside a column', () => {
    assert.deepEqual(keys(moveItem(items, 'd', 'todo', 0), 'todo'), ['d', 'a', 'b']);
    assert.deepEqual(keys(moveItem(items, 'a', 'todo', 2), 'todo'), ['b', 'd', 'a']);
  });
  it('moves into an empty column', () => {
    assert.deepEqual(keys(moveItem(items, 'a', 'review', 0), 'review'), ['a']);
  });
  it('does not change the input and ignores unknown keys', () => {
    moveItem(items, 'a', 'done', 0);
    assert.equal(items[0].column, 'todo');
    assert.equal(moveItem(items, 'zz', 'done', 0), items);
  });
  it('honors rowKey and field', () => {
    const list = [{ id: 1, status: 'x' }, { id: 2, status: 'y' }];
    const next = moveItem(list, 1, 'y', 1, { rowKey: 'id', field: 'status' });
    assert.deepEqual(next.map((it) => [it.id, it.status]), [[2, 'y'], [1, 'y']]);
  });
});

describe('positionOf', () => {
  it('gives the column and the index inside it', () => {
    assert.deepEqual(positionOf(items, 'd'), { column: 'todo', index: 2 });
    assert.equal(positionOf(items, 'zz'), null);
  });
});
