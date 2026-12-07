import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cardKeyAction, itemsOf, moveItem, positionOf, wipLevel } from '@klaveriuzent/essential-ui-core/KanbanBoard/kanban.js';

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


describe('swimlanes', () => {
  const laned = [
    { key: 'a', column: 'todo', lane: 'high' },
    { key: 'b', column: 'todo', lane: 'low' },
    { key: 'c', column: 'done', lane: 'high' },
  ];
  const lk = (list, col, lane) => itemsOf(list, col, 'column', { laneField: 'lane', lane }).map((it) => it.key);
  it('reads one cell', () => {
    assert.deepEqual(lk(laned, 'todo', 'high'), ['a']);
    assert.deepEqual(lk(laned, 'todo', 'low'), ['b']);
  });
  it('moves to another column and lane', () => {
    const next = moveItem(laned, 'b', 'done', 0, { laneField: 'lane', toLane: 'high' });
    assert.deepEqual(lk(next, 'done', 'high'), ['b', 'c']);
    assert.deepEqual(lk(next, 'todo', 'low'), []);
  });
  it('keeps the lane when none is given', () => {
    const next = moveItem(laned, 'a', 'done', 9, { laneField: 'lane' });
    assert.deepEqual(lk(next, 'done', 'high'), ['c', 'a']);
  });
  it('gives the position inside the cell', () => {
    assert.deepEqual(positionOf(laned, 'c', { laneField: 'lane' }), { column: 'done', lane: 'high', index: 0 });
  });
});

describe('wipLevel', () => {
  it('rates the use of a limit', () => {
    assert.equal(wipLevel(3, 0), null);
    assert.equal(wipLevel(2, 5).tone, 'ok');
    assert.equal(wipLevel(4, 5).tone, 'near');
    assert.equal(wipLevel(6, 5).tone, 'over');
  });
});

describe('cardKeyAction', () => {
  it('opens on Enter when the board has onItemClick, picks up on Space', () => {
    assert.equal(cardKeyAction('Enter', { clickable: true }), 'open');
    assert.equal(cardKeyAction(' ', { clickable: true }), 'pick');
  });
  it('picks up on Enter too without onItemClick', () => {
    assert.equal(cardKeyAction('Enter'), 'pick');
    assert.equal(cardKeyAction(' '), 'pick');
  });
  it('drops on Space / Enter and cancels on Escape while held', () => {
    assert.equal(cardKeyAction(' ', { held: true, clickable: true }), 'drop');
    assert.equal(cardKeyAction('Enter', { held: true, clickable: true }), 'drop');
    assert.equal(cardKeyAction('Escape', { held: true }), 'cancel');
  });
  it('ignores other keys', () => {
    assert.equal(cardKeyAction('Escape'), null);
    assert.equal(cardKeyAction('a', { held: true }), null);
  });
});
