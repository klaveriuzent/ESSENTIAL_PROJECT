import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bubbleRadius, nearestPoint, sankeyLayout, sankeyLinkPath, squarify, treemapLayout, treemapValue } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

describe('scatter helpers', () => {
  it('sizes bubbles by area', () => {
    close(bubbleRadius(0, 0, 100, 4, 24), 4);
    close(bubbleRadius(100, 0, 100, 4, 24), 24);
    close(bubbleRadius(50, 0, 100, 0, 20), Math.sqrt(200));
    close(bubbleRadius(500, 0, 100), 24);
    close(bubbleRadius(null, 0, 100), 4);
    close(bubbleRadius(5, 5, 5, 4, 24), 14);
  });
  it('finds the nearest point within reach', () => {
    const pts = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 50, y: 50 }];
    assert.equal(nearestPoint(pts, 8, 1), 1);
    assert.equal(nearestPoint(pts, 30, 30, 10), -1);
    assert.equal(nearestPoint([], 0, 0), -1);
  });
});

describe('treemap', () => {
  it('splits the box with areas in proportion, in input order', () => {
    const vals = [6, 6, 4, 3, 2, 2, 1];
    const rects = squarify(vals, 0, 0, 600, 400);
    const total = vals.reduce((a, b) => a + b, 0);
    rects.forEach((r, i) => close(r.w * r.h, (vals[i] / total) * 600 * 400, 1e-6));
    // inside the box, no overlaps
    for (const r of rects) assert.ok(r.x >= -1e-9 && r.y >= -1e-9 && r.x + r.w <= 600 + 1e-6 && r.y + r.h <= 400 + 1e-6);
    for (let i = 0; i < rects.length; i++)
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        assert.ok(ox <= 1e-6 || oy <= 1e-6, `tiles ${i} and ${j} overlap`);
      }
    // reasonably square
    for (const r of rects) assert.ok(Math.max(r.w / r.h, r.h / r.w) < 3);
  });
  it('gives empty tiles to zero and missing values', () => {
    const rects = squarify([3, 0, null, 1], 0, 0, 100, 100);
    assert.equal(rects[1].w * rects[1].h, 0);
    assert.equal(rects[2].w, 0);
    close(rects[0].w * rects[0].h, 7500);
  });
  it('lays out groups with their children', () => {
    const data = [
      { name: 'ATK', children: [{ name: 'Kertas', value: 30 }, { name: 'Tinta', value: 10 }] },
      { name: 'IT', value: 60 },
      { name: 'Kosong', children: [{ name: 'x', value: 0 }] },
    ];
    assert.equal(treemapValue(data[0]), 40);
    const tiles = treemapLayout(data, 400, 300, { gap: 0, header: 20 });
    assert.deepEqual(tiles.map((t) => t.path.join('/')), ['ATK', 'ATK/Kertas', 'ATK/Tinta', 'IT']);
    const it = tiles.find((t) => t.name === 'IT');
    close(it.w * it.h, 0.6 * 400 * 300);
    assert.equal(it.leaf, true);
    const atk = tiles[0];
    assert.equal(atk.leaf, false);
    assert.ok(tiles[1].y >= atk.y + 20);
  });
});

describe('sankey', () => {
  const rows = [
    { source: 'PR', target: 'PO', value: 80 },
    { source: 'PR', target: 'Ditolak', value: 20 },
    { source: 'PO', target: 'Diterima', value: 70 },
    { source: 'PO', target: 'Batal', value: 10 },
    { source: 'Diterima', target: 'PR', value: 5 }, // a cycle: dropped
    { source: 'PO', target: 'PO', value: 3 }, // to itself: dropped
    { source: 'PO', target: 'Nol', value: 0 }, // no value: dropped
  ];
  it('puts nodes in columns and scales heights to the flow', () => {
    const { nodes, links, dropped } = sankeyLayout(rows, 600, 300, { nodePadding: 10 });
    assert.deepEqual(dropped, [4, 5, 6]);
    const by = Object.fromEntries(nodes.map((n) => [n.id, n]));
    assert.equal(by.PR.depth, 0);
    assert.equal(by.PO.depth, 1);
    assert.equal(by.Diterima.depth, 2);
    assert.equal(by.Ditolak.depth, 2); // justify: an end goes to the last column
    assert.equal(by.PR.value, 100);
    close(by.PR.x0, 0);
    close(by.Diterima.x1, 600);
    // the fullest column fills the height
    const col2 = nodes.filter((n) => n.depth === 2);
    const used = col2.reduce((s, n) => s + n.y1 - n.y0, 0) + (col2.length - 1) * 10;
    close(used, 300, 1e-6);
    for (const n of nodes) assert.ok(n.y0 >= -1e-6 && n.y1 <= 300 + 1e-6, `${n.id} inside`);
    // bands leaving a node fill it exactly
    const out = links.filter((l) => l.source === 'PR');
    close(out.reduce((s, l) => s + l.width, 0), by.PR.y1 - by.PR.y0);
    assert.ok(out.every((l) => l.sy >= by.PR.y0 - 1e-6 && l.sy + l.width <= by.PR.y1 + 1e-6));
  });
  it('left align keeps ends in their own column', () => {
    const { nodes } = sankeyLayout(rows.slice(0, 4), 600, 300, { align: 'left' });
    assert.equal(nodes.find((n) => n.id === 'Ditolak').depth, 1);
  });
  it('draws a band', () => {
    assert.equal(sankeyLinkPath(0, 0, 100, 50, 10), 'M0,0C50,0 50,50 100,50L100,60C50,60 50,10 0,10Z');
    assert.deepEqual(sankeyLayout([], 100, 100).nodes, []);
  });
});
