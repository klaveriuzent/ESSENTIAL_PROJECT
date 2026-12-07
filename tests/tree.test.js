import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { conductCheck, indexTree, parentKeys, searchTree, summarizeChecked, textOfTitle, toggleCheck, visibleRows } from '@klaveriuzent/essential-ui-core/Tree/treeUtils.js';

const data = [
  {
    key: 'hq',
    title: 'Kantor Pusat',
    children: [
      { key: 'fin', title: 'Keuangan', children: [{ key: 'ap', title: 'Hutang' }, { key: 'ar', title: 'Piutang' }] },
      { key: 'proc', title: 'Purchasing' },
      { key: 'it', title: 'IT', disabled: true },
    ],
  },
  { key: 'site', title: 'Cabang' },
];
const index = indexTree(data);
const sorted = (s) => [...s].sort();

describe('tree', () => {
  it('indexes keys, parents and depth', () => {
    assert.deepEqual(index.order, ['hq', 'fin', 'ap', 'ar', 'proc', 'it', 'site']);
    assert.equal(index.byKey.get('ap').parent, 'fin');
    assert.deepEqual(index.byKey.get('ap').path, ['hq', 'fin']);
    assert.deepEqual(parentKeys(index), ['hq', 'fin']);
  });

  it('cascades checks down and up, skipping disabled nodes', () => {
    const { checked, half } = conductCheck(index, ['hq']);
    assert.deepEqual(sorted(checked), ['ap', 'ar', 'fin', 'hq', 'proc']);
    assert.equal(half.size, 0);
    const partial = conductCheck(index, ['ap']);
    assert.deepEqual(sorted(partial.checked), ['ap']);
    assert.deepEqual(sorted(partial.half), ['fin', 'hq']);
    // all children checked -> parent checked
    assert.ok(conductCheck(index, ['ap', 'ar']).checked.has('fin'));
  });

  it('toggles a subtree and its ancestors', () => {
    let s = toggleCheck(index, [], 'fin', true);
    assert.deepEqual(sorted(s.checked), ['ap', 'ar', 'fin']);
    assert.deepEqual(sorted(s.half), ['hq']);
    s = toggleCheck(index, ['hq'], 'ar', false);
    assert.ok(!s.checked.has('hq') && !s.checked.has('fin'));
    assert.deepEqual(sorted(s.half), ['fin', 'hq']);
    // strict: no cascading
    assert.deepEqual(sorted(toggleCheck(index, ['ap'], 'hq', true, true).checked), ['ap', 'hq']);
  });

  it('summarizes checked keys', () => {
    const { checked } = conductCheck(index, ['fin']);
    assert.deepEqual(summarizeChecked(index, checked, 'parent'), ['fin']);
    assert.deepEqual(summarizeChecked(index, checked, 'child'), ['ap', 'ar']);
    assert.deepEqual(summarizeChecked(index, checked, 'all'), ['fin', 'ap', 'ar']);
  });

  it('searches and keeps the path to each match', () => {
    const r = searchTree(index, (n) => n.title.toLowerCase().includes('hutang'));
    assert.deepEqual(sorted(r.matched), ['ap']);
    assert.deepEqual(sorted(r.ancestors), ['fin', 'hq']);
    assert.deepEqual(sorted(r.visible), ['ap', 'fin', 'hq']);
  });

  it('lists the rows on screen', () => {
    assert.deepEqual(visibleRows(data, new Set()).map((r) => r.key), ['hq', 'site']);
    const rows = visibleRows(data, new Set(['hq', 'fin']));
    assert.deepEqual(rows.map((r) => r.key), ['hq', 'fin', 'ap', 'ar', 'proc', 'it', 'site']);
    const ap = rows.find((r) => r.key === 'ap');
    assert.equal(ap.depth, 2);
    assert.deepEqual(ap.lines, [true, true]); // hq has a sibling below, fin too
    assert.equal(rows.find((r) => r.key === 'ar').last, true);
    assert.deepEqual(visibleRows(data, new Set(['hq']), new Set(['hq', 'proc'])).map((r) => r.key), ['hq', 'proc']);
  });

  it('reads plain text from titles', () => {
    assert.equal(textOfTitle(['A', { props: { children: 'B' } }, 3]), 'AB3');
  });
});
