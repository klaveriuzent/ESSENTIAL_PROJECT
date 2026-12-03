import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  boundsOf,
  connect,
  edgePath,
  fitView,
  freeSpot,
  layoutFlow,
  layoutFlowWithBends,
  nextKey,
  rankNodes,
  removeEdge,
  removeNode,
  splitBackEdges,
  throughPath,
} from '../src/components/FlowDiagram/flow.js';

const keys = ['start', 'check', 'manager', 'supervisor', 'purchasing'];
const edges = [
  { from: 'start', to: 'check' },
  { from: 'check', to: 'manager' },
  { from: 'check', to: 'supervisor' },
  { from: 'manager', to: 'purchasing' },
  { from: 'supervisor', to: 'purchasing' },
];

describe('splitBackEdges', () => {
  it('finds the edge that closes a cycle', () => {
    const loop = [...edges, { from: 'purchasing', to: 'check' }];
    const { forward, back } = splitBackEdges(keys, loop);
    assert.deepEqual(back, [{ from: 'purchasing', to: 'check' }]);
    assert.equal(forward.length, edges.length);
  });
  it('handles a graph that is only a cycle', () => {
    const { back } = splitBackEdges(['a', 'b'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }]);
    assert.equal(back.length, 1);
  });
});

describe('rankNodes', () => {
  it('puts each node one column after its furthest predecessor', () => {
    const rank = rankNodes(keys, edges);
    assert.deepEqual([...rank], [['start', 0], ['check', 1], ['manager', 2], ['supervisor', 2], ['purchasing', 3]]);
  });
  it('takes the longest chain', () => {
    const rank = rankNodes(['a', 'b', 'c'], [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'a', to: 'c' }]);
    assert.equal(rank.get('c'), 2);
  });
  it('ignores back edges', () => {
    const rank = rankNodes(keys, [...edges, { from: 'purchasing', to: 'start' }]);
    assert.equal(rank.get('start'), 0);
  });
});

describe('layoutFlow', () => {
  it('places columns left to right and centers short columns', () => {
    const pos = layoutFlow(keys, edges, { colGap: 100, rowGap: 50 });
    assert.deepEqual(pos.get('start'), { x: 0, y: 25 });
    assert.deepEqual(pos.get('manager'), { x: 200, y: 0 });
    assert.deepEqual(pos.get('supervisor'), { x: 200, y: 50 });
    assert.deepEqual(pos.get('purchasing'), { x: 300, y: 25 });
  });
});

describe('layoutFlowWithBends', () => {
  it('gives an edge that skips a column its own place there', () => {
    const k = ['a', 'b', 'c', 'd'];
    const e = [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'a', to: 'd' }, { from: 'c', to: 'd' }];
    const { positions, bends } = layoutFlowWithBends(k, e, { colGap: 100, rowGap: 50 });
    // a -> d skips columns 1 and 2: two bends, in rows other than b and c
    assert.equal(bends.get(2).length, 2);
    assert.deepEqual(bends.get(2).map((p) => p.x), [100, 200]);
    assert.notEqual(bends.get(2)[0].y, positions.get('b').y);
    assert.equal(bends.has(0), false);
  });
});

describe('throughPath', () => {
  it('joins the points with curves', () => {
    assert.equal(throughPath([{ x: 0, y: 0 }, { x: 100, y: 20 }, { x: 200, y: 20 }]), 'M0,0 C50,0 50,20 100,20 C150,20 150,20 200,20');
  });
});

describe('edgePath', () => {
  it('draws an S-curve forward', () => {
    assert.equal(edgePath({ x: 0, y: 0 }, { x: 100, y: 50 }), 'M0,0 C50,0 50,50 100,50');
  });
  it('loops below when going back', () => {
    const d = edgePath({ x: 300, y: 20 }, { x: 0, y: 20 }, { loopY: 200 });
    assert.match(d, /^M300,20 H308/);
    assert.match(d, /V188/);
    assert.match(d, / H0$/);
  });
});

describe('bounds and fit', () => {
  it('measures the boxes', () => {
    const pos = new Map([['a', { x: 0, y: 0 }], ['b', { x: 200, y: 100 }]]);
    assert.deepEqual(boundsOf(pos, 140, 90, 10), { x: 0, y: 0, width: 340, height: 200 });
  });
  it('fits without zooming in past 1', () => {
    assert.deepEqual(fitView({ x: 0, y: 0, width: 100, height: 50 }, 400, 200, { padding: 0 }), { zoom: 1, x: 150, y: 75 });
    const f = fitView({ x: 0, y: 0, width: 800, height: 100 }, 400, 400, { padding: 0 });
    assert.equal(f.zoom, 0.5);
  });
});


describe('editing helpers', () => {
  const base = [{ from: 'a', to: 'b' }, { from: 'a', fromPort: 'no', to: 'c' }];
  it('connects, refusing self links and duplicates', () => {
    assert.deepEqual(connect(base, { from: 'b', to: 'c' }), [...base, { from: 'b', to: 'c' }]);
    assert.equal(connect(base, { from: 'b', to: 'b' }), null);
    assert.equal(connect(base, { from: 'a', to: 'b' }), null);
    // another output port to the same target is a different link
    assert.equal(connect(base, { from: 'a', fromPort: 'no', to: 'b' }).length, 3);
  });
  it('removes a step with its links, and a single link', () => {
    const data = { nodes: [{ key: 'a' }, { key: 'b' }, { key: 'c' }], edges: base };
    assert.deepEqual(removeNode(data, 'a'), { nodes: [{ key: 'b' }, { key: 'c' }], edges: [] });
    assert.deepEqual(removeEdge(base, 0), [base[1]]);
  });
  it('makes unused keys', () => {
    assert.equal(nextKey(['step-1', 'step-2'], 'step'), 'step-3');
    assert.equal(nextKey([], 'approval'), 'approval-1');
  });
  it('finds a free spot next to taken ones', () => {
    const taken = new Map([['a', { x: 200, y: 0 }]]);
    assert.deepEqual(freeSpot(taken, { x: 200, y: 0 }), { x: 200, y: 120 });
    assert.deepEqual(freeSpot(taken, { x: 600, y: 0 }), { x: 600, y: 0 });
  });
});
