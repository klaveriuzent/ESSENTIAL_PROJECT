import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  arrangeGroups,
  boundsOf,
  boxesInRect,
  connect,
  copyNodes,
  copySelection,
  disconnectNode,
  duplicateNode,
  edgePath,
  fitView,
  freeSpot,
  groupBox,
  layoutFlow,
  layoutFlowWithBends,
  nextKey,
  nodesInRect,
  pasteNodes,
  pathInfo,
  pruneGroups,
  rankNodes,
  removeEdge,
  removeNode,
  setNodeGroup,
  splitBackEdges,
  throughPath,
  validateFlow,
} from '@klaveriuzent/essential-ui-core/FlowDiagram/flow.js';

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

describe('duplicateNode / disconnectNode', () => {
  const data = {
    nodes: [
      { key: 'approver-1', type: 'approver', title: 'Manager', x: 0, y: 0 },
      { key: 'po', title: 'PO', x: 200, y: 0 },
    ],
    edges: [{ from: 'approver-1', to: 'po' }],
  };
  const positions = new Map(data.nodes.map((n) => [n.key, { x: n.x, y: n.y }]));

  it('copies the fields under a new key, below the source, without links', () => {
    const next = duplicateNode(data, 'approver-1', positions);
    assert.deepEqual(next.node, { type: 'approver', title: 'Manager', key: 'approver-2', x: 0, y: 120 });
    assert.equal(next.nodes.length, 3);
    assert.equal(next.edges, data.edges);
    assert.equal(duplicateNode(data, 'po', positions).node.key, 'po-1');
    assert.equal(duplicateNode(data, 'missing', positions), null);
  });

  it('removes every link of a step', () => {
    const next = disconnectNode(data, 'po');
    assert.deepEqual(next.edges, []);
    assert.deepEqual(next.removed, data.edges);
    assert.equal(disconnectNode(data, 'other').edges.length, 1);
  });
});

describe('groups', () => {
  const positions = new Map([
    ['a', { x: 0, y: 0 }],
    ['b', { x: 200, y: 40 }],
  ]);

  it('boxes the steps with a header on top', () => {
    assert.deepEqual(groupBox({ nodes: ['a', 'b'] }, positions, { w: 100, h: 80, pad: 10, header: 30 }), { x: -10, y: -40, w: 320, h: 170 });
    assert.equal(groupBox({ nodes: ['gone'] }, positions), null);
  });

  it('moves a step between groups and drops empty ones', () => {
    const groups = [
      { key: 'g1', nodes: ['a'] },
      { key: 'g2', nodes: ['b'] },
    ];
    assert.deepEqual(setNodeGroup(groups, 'a', 'g2'), [{ key: 'g2', nodes: ['b', 'a'] }]);
    assert.deepEqual(setNodeGroup(groups, 'b', null), [{ key: 'g1', nodes: ['a'] }]);
    assert.deepEqual(setNodeGroup(groups, 'c', 'g1'), [{ key: 'g1', nodes: ['a', 'c'] }, groups[1]]);
    assert.deepEqual(pruneGroups(groups, ['b']), [groups[1]]);
  });
});

describe('validateFlow', () => {
  const node = (key, extra) => ({ key, title: key, ...extra });

  it('passes a complete route', () => {
    const nodes = [node('a'), node('c', { outputs: ['yes', 'no'] }), node('b'), node('end')];
    const edges = [
      { from: 'a', to: 'c' },
      { from: 'c', to: 'b', fromPort: 'yes' },
      { from: 'c', to: 'end', fromPort: 'no' },
      { from: 'b', to: 'end' },
    ];
    assert.deepEqual(validateFlow({ nodes, edges }), []);
    assert.deepEqual(validateFlow({ nodes: [node('only')], edges: [] }), []);
  });

  it('finds unlinked steps, open outputs, unreachable loops and a missing end', () => {
    const nodes = [node('a'), node('c', { outputs: ['yes', 'no'] }), node('x'), node('l1'), node('l2'), node('end')];
    const edges = [
      { from: 'a', to: 'c' },
      { from: 'c', to: 'end', fromPort: 'yes' },
      { from: 'l1', to: 'l2' },
      { from: 'l2', to: 'l1' },
    ];
    assert.deepEqual(validateFlow({ nodes, edges }), [
      { type: 'openOutput', key: 'c', port: 'no' },
      { type: 'unlinked', key: 'x' },
      { type: 'unreachable', key: 'l1' },
      { type: 'unreachable', key: 'l2' },
    ]);
    const loop = { nodes: [node('a'), node('b')], edges: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] };
    assert.deepEqual(validateFlow(loop), [{ type: 'noEnd' }]);
  });
});

describe('copy, paste, box select, path', () => {
  const data = {
    nodes: [{ key: 'approver-1', type: 'approver' }, { key: 'po' }, { key: 'other' }],
    edges: [{ from: 'approver-1', to: 'po', label: 'ok' }, { from: 'po', to: 'other' }],
  };
  const positions = new Map([
    ['approver-1', { x: 0, y: 0 }],
    ['po', { x: 200, y: 40 }],
    ['other', { x: 400, y: 0 }],
  ]);

  it('copies steps with the links between them and pastes them under new keys', () => {
    const clip = copyNodes(data, ['approver-1', 'po'], positions);
    assert.deepEqual(clip.edges, [data.edges[0]]);
    const next = pasteNodes(data, clip);
    assert.deepEqual(next.added.map((n) => [n.key, n.x, n.y]), [['approver-2', 32, 32], ['po-1', 232, 72]]);
    assert.deepEqual(next.addedEdges, [{ from: 'approver-2', to: 'po-1', label: 'ok' }]);
    assert.equal(next.nodes.length, 5);
    assert.deepEqual(pasteNodes(data, clip, { at: { x: 500, y: 300 } }).added.map((n) => [n.x, n.y]), [[500, 300], [700, 340]]);
    assert.equal(pasteNodes(data, { nodes: [], edges: [] }), null);
    // a hand-built clip: lists may be missing, and links or groups may name steps that are not in it
    assert.equal(pasteNodes(data, { notes: [{ key: 'n', text: 'x', x: 0, y: 0 }] }).addedNotes.length, 1);
    const loose = pasteNodes(data, { nodes: [data.nodes[0]], edges: data.edges, groups: [{ key: 'g', nodes: [data.nodes[0].key, 'missing'] }] });
    assert.equal(loose.added.length, 1);
    assert.ok(loose.addedEdges.every((e) => loose.added.some((n) => n.key === e.from) && loose.added.some((n) => n.key === e.to)));
    assert.deepEqual(loose.addedGroups[0].nodes, [loose.added[0].key]);
  });

  it('finds the steps in a rectangle drawn in any direction', () => {
    assert.deepEqual(nodesInRect(positions, { x0: 250, y0: 100, x1: -10, y1: -10 }, { cardX: 0, w: 56, h: 56 }), ['approver-1', 'po']);
    assert.deepEqual(nodesInRect(positions, { x0: 60, y0: 0, x1: 190, y1: 30 }), []);
  });

  it('numbers the steps of a path and finds the links walked', () => {
    const { order, walked } = pathInfo(data.edges, ['approver-1', 'po', 'approver-1']);
    assert.deepEqual([...order], [['approver-1', 1], ['po', 2]]);
    assert.deepEqual([...walked], [0]);
  });
});

describe('copying groups and notes, tidying with groups', () => {
  const data = {
    nodes: [{ key: 'a' }, { key: 'b' }, { key: 'c' }],
    edges: [{ from: 'a', to: 'b' }],
    groups: [
      { key: 'group-1', title: 'Purchasing', nodes: ['a', 'b'] },
      { key: 'group-2', nodes: ['c'] },
    ],
    notes: [{ key: 'note-1', x: -100, y: -50, text: 'hi' }],
  };
  const positions = new Map([
    ['a', { x: 0, y: 0 }],
    ['b', { x: 180, y: 0 }],
    ['c', { x: 360, y: 0 }],
  ]);

  it('copies the groups whose steps are all copied, and the chosen notes', () => {
    const clip = copySelection(data, ['a', 'b'], ['note-1'], positions);
    assert.deepEqual(clip.groups.map((g) => g.key), ['group-1']);
    assert.deepEqual(clip.notes.map((n) => n.key), ['note-1']);
    const next = pasteNodes(data, clip, { offset: 10 });
    assert.deepEqual(next.addedGroups, [{ key: 'group-3', title: 'Purchasing', nodes: ['a-1', 'b-1'] }]);
    assert.deepEqual(next.addedNotes, [{ key: 'note-2', x: -90, y: -40, text: 'hi' }]);
    assert.equal(next.groups.length, 3);
    // the note is the top-left corner of the copy
    assert.deepEqual(pasteNodes(data, clip, { at: { x: 0, y: 0 } }).added.map((n) => [n.x, n.y]), [
      [100, 50],
      [280, 50],
    ]);
    assert.equal(pasteNodes(data, { nodes: [], edges: [], notes: [data.notes[0]] }).addedNotes.length, 1);
  });

  it('finds boxes in a rectangle', () => {
    const boxes = new Map([
      ['n1', { x: 0, y: 0, w: 100, h: 50 }],
      ['n2', { x: 300, y: 0, w: 100, h: 50 }],
    ]);
    assert.deepEqual(boxesInRect(boxes, { x0: 90, y0: 40, x1: 200, y1: 200 }), ['n1']);
  });

  it('keeps a group together and lets groups side by side share a lane', () => {
    // the group's second step sits a row below an outsider in the column before it
    const layout = new Map([
      ['s', { x: 0, y: 60 }],
      ['g1', { x: 180, y: 0 }],
      ['o', { x: 180, y: 120 }],
      ['g2', { x: 360, y: 120 }],
      ['h1', { x: 540, y: 60 }],
    ]);
    const groups = [
      { key: 'G', nodes: ['g1', 'g2'] },
      { key: 'H', nodes: ['h1'] },
    ];
    const out = arrangeGroups(layout, groups, { rowGap: 100, before: () => 40, after: 10 });
    // G and H share one lane, on one row; o (in G's columns) gets a lane of its own, so it does not sit inside G
    assert.equal(out.get('g1').y, out.get('g2').y);
    assert.equal(out.get('g1').y, out.get('h1').y);
    assert.deepEqual([out.get('g1').x, out.get('g2').x, out.get('h1').x], [180, 360, 540]);
    assert.notEqual(out.get('o').y, out.get('g1').y);
    assert.equal(out.get('s').y, out.get('g1').y); // outside G's columns, so it may share the row
    assert.equal(out.size, 5);
  });
});
