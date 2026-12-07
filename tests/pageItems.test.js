import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pageItems } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';

describe('pageItems', () => {
  it('lists every page up to 7', () => {
    assert.deepEqual(pageItems(1, 5), [1, 2, 3, 4, 5]);
    assert.deepEqual(pageItems(4, 7), [1, 2, 3, 4, 5, 6, 7]);
  });

  it('near the start: one ellipsis before the last page', () => {
    assert.deepEqual(pageItems(1, 20), [1, 2, 3, 4, 5, 6, 'next-more', 20]);
  });

  it('in the middle: ellipses on both sides, two pages around the current one', () => {
    assert.deepEqual(pageItems(10, 20), [1, 'prev-more', 8, 9, 10, 11, 12, 'next-more', 20]);
  });

  it('near the end: one ellipsis after the first page', () => {
    assert.deepEqual(pageItems(20, 20), [1, 'prev-more', 15, 16, 17, 18, 19, 20]);
  });

  it('always shows the same number of slots when there are many pages', () => {
    for (let p = 1; p <= 30; p++) assert.ok(pageItems(p, 30).length <= 9, `page ${p}`);
  });
});
