import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { selectAllKeys, selectionBarRootClass } from '@klaveriuzent/essential-ui-core/recipes/selection-bar.js';

describe('selection bar', () => {
  it('select all keeps earlier picks first and skips disabled keys', () => {
    assert.deepEqual(selectAllKeys([3], [1, 2, 3, 4], (k) => k === 2), [3, 1, 4]);
    assert.deepEqual(selectAllKeys([], ['a', 'a', 'b']), ['a', 'b']);
  });

  it('top is an inline band, bottom floats and fades when closed', () => {
    assert.match(selectionBarRootClass('top'), /border-s-primary/);
    assert.match(selectionBarRootClass('top', false), /hidden/);
    assert.match(selectionBarRootClass('bottom'), /fixed/);
    assert.match(selectionBarRootClass('bottom', false), /opacity-0/);
  });
});
