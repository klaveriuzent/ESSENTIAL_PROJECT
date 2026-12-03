import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../lib/cx.js';
import { Check, Clock, Loader2, Maximize, Minus, Plus, Redo2, Trash2, Undo2, X } from '../../lib/icons.jsx';
import Dropdown from '../Dropdown/Dropdown.jsx';
import {
  boundsOf,
  connect,
  edgeMid,
  edgePath,
  fitView,
  freeSpot,
  layoutFlowWithBends,
  nextKey,
  removeEdge,
  removeNode,
  throughPath,
} from './flow.js';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);
const fgVar = (c) => (THEME.includes(c) ? `var(--fg-${c})` : c);

// node geometry (diagram units): a square card with the label below it, inside a box of BOX_W x BOX_H
const CARD = 56;
const BOX_W = 148;
const BOX_H = 96;
const CARD_X = (BOX_W - CARD) / 2;
const COL_GAP = 180;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;
const HISTORY = 50;
const NONE = []; // stable default, so the prop-sync effect does not run on every render

const STATUS = {
  done: { badge: 'bg-success text-white', icon: <Check strokeWidth={3} />, label: 'done' },
  running: { badge: 'bg-primary text-white', icon: <Loader2 className="animate-spin" strokeWidth={3} />, label: 'running' },
  error: { badge: 'bg-danger text-white', icon: <X strokeWidth={3} />, label: 'failed' },
  waiting: { badge: 'bg-gray-400 text-white dark:bg-gray-500', icon: <Clock strokeWidth={3} />, label: 'waiting' },
};

const DEFAULT_LOCALE = {
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  steps: 'Steps',
  addStep: 'Add step',
  addAfter: 'Add a step after',
  undo: 'Undo',
  redo: 'Redo',
  remove: 'Delete',
  newStep: 'New step',
};

/** Output ports of a node: its `outputs` names, or one unnamed port. */
const outputsOf = (node) => (node?.outputs?.length ? node.outputs : [null]);

const toolButton =
  'flex size-8 cursor-pointer items-center justify-center text-ink/60 transition-colors hover:bg-black/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent dark:text-ink-dark/60 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4';

/**
 * Diagram of steps joined by curved arrows, e.g. an approval route that branches on the amount, or
 * a process (request → order → receipt → invoice) with the state of every step. Laid out left to
 * right on its own; drag the background to pan, Ctrl + wheel or the buttons to zoom, drag a step to
 * move it. Edges that go back (loops) run below the diagram.
 *
 * With `editable` it becomes an editor: drag from a step's output dot to another step to link them,
 * use + (after an open output, or in the toolbar) to add a step from `nodeTemplates`, click a step or
 * a link and press Delete to remove it, Ctrl+Z / Ctrl+Y to undo / redo. Every change reaches
 * `onChange({ nodes, edges }, action)`; after the first edit every step carries its x / y.
 *
 * @param {{key, title, description?, icon?, color?, status?, outputs?, x?, y?}[]} nodes
 *        status: 'done' | 'running' | 'error' | 'waiting'; outputs: names of several output ports
 *        (e.g. ['yes', 'no']) shown on the right of the card; x / y: fixed position instead of the layout
 * @param {{from, to, fromPort?, label?}[]} edges   fromPort: one of the source's outputs
 * @param {number|string} height         default 360
 * @param {boolean} editable             link, add, delete, undo (see above)
 * @param {({nodes, edges}, action) => void} onChange   action: { type: 'connect'|'add'|'delete'|'move'|'undo'|'redo', ... }
 * @param {object[]} nodeTemplates       steps offered by + : node fields without key / x / y (default: one "New step")
 * @param {(edge, {nodes, edges}) => boolean} canConnect   return false to refuse a new link
 * @param {boolean} draggable            steps can be moved by dragging (default true)
 * @param {(key, {x, y}) => void} onNodeMove   after a step was dragged to a new place
 * @param {(node) => void} onNodeClick
 * @param {(node) => void} onNodeDoubleClick   e.g. open a drawer to edit the step
 * @param {string} selectedKey           highlights one step
 * @param {boolean} controls             zoom / fit buttons (default true)
 * @param {object} locale
 */
export default function FlowDiagram({
  nodes: nodesProp = NONE,
  edges: edgesProp = NONE,
  height = 360,
  editable = false,
  onChange,
  nodeTemplates,
  canConnect,
  draggable = true,
  onNodeMove,
  onNodeClick,
  onNodeDoubleClick,
  selectedKey,
  controls = true,
  locale: localeProp,
  'aria-label': ariaLabel,
  className,
}) {
  const locale = { ...DEFAULT_LOCALE, ...localeProp };
  const templates = nodeTemplates?.length ? nodeTemplates : [{ title: locale.newStep }];
  const viewRef = useRef(null);
  const [data, setData] = useState({ nodes: nodesProp, edges: edgesProp });
  const [moved, setMoved] = useState({}); // key -> { x, y } while / after dragging (read-only mode keeps it here)
  const [view, setView] = useState(null); // { zoom, x, y }
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [sel, setSel] = useState(null); // { type: 'node', key } | { type: 'edge', index }
  const [linking, setLinking] = useState(null); // { from, port, x, y, over }
  const history = useRef({ past: [], future: [] });
  const drag = useRef(null);

  // new nodes / edges from the parent replace the ones shown (a controlled editor passes back what it got)
  useEffect(() => {
    setData({ nodes: nodesProp, edges: edgesProp });
    setMoved({});
  }, [nodesProp, edgesProp]);
  const { nodes, edges } = data;

  // ---- layout ----
  const keys = nodes.map((n) => n.key);
  const { positions: layout, bends } = useMemo(() => layoutFlowWithBends(keys, edges, { colGap: COL_GAP }), [nodes, edges]); // eslint-disable-line react-hooks/exhaustive-deps -- keys follow nodes
  const placedByHand = (n) => !!moved[n.key] || (n.x !== undefined && n.y !== undefined);
  const posOf = (n) => moved[n.key] ?? (n.x !== undefined && n.y !== undefined ? { x: n.x, y: n.y } : layout.get(n.key) ?? { x: 0, y: 0 });
  const positions = new Map(nodes.map((n) => [n.key, posOf(n)]));
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const lowest = Math.max(0, ...[...positions.values()].map((p) => p.y + CARD));
  const loopCount = edges.filter((e) => positions.has(e.from) && positions.has(e.to) && positions.get(e.to).x - positions.get(e.from).x < BOX_W / 2).length;
  const hasLoop = loopCount > 0;
  const loopY = lowest + 64;
  let loops = 0; // each loop gets its own lane below the diagram, so loops and their labels do not overlap

  const portOut = (n, port) => {
    const p = positions.get(n.key);
    const outs = outputsOf(n);
    const i = Math.max(0, outs.indexOf(port ?? null));
    return { x: p.x + CARD_X + CARD, y: p.y + (CARD * (i + 1)) / (outs.length + 1) };
  };
  const portIn = (n) => {
    const p = positions.get(n.key);
    return { x: p.x + CARD_X, y: p.y + CARD / 2 };
  };

  // ---- editing: every change goes through commit (history + onChange) ----
  const commit = (next, action) => {
    // freeze every step where it is now, so adding / removing one does not reshuffle the others
    const fixed = { ...next, nodes: next.nodes.map((n) => (n.x !== undefined && n.y !== undefined ? n : { ...n, ...(positions.get(n.key) ?? {}) })) };
    const h = history.current;
    h.past = [...h.past, data].slice(-HISTORY);
    h.future = [];
    setData(fixed);
    setMoved({});
    onChange?.(fixed, action);
  };
  const undo = () => {
    const h = history.current;
    if (!h.past.length) return;
    h.future = [data, ...h.future];
    const prev = h.past.at(-1);
    h.past = h.past.slice(0, -1);
    setData(prev);
    setMoved({});
    setSel(null);
    onChange?.(prev, { type: 'undo' });
  };
  const redo = () => {
    const h = history.current;
    if (!h.future.length) return;
    h.past = [...h.past, data];
    const next = h.future[0];
    h.future = h.future.slice(1);
    setData(next);
    setMoved({});
    setSel(null);
    onChange?.(next, { type: 'redo' });
  };
  const removeSelected = () => {
    if (!sel) return;
    if (sel.type === 'node') commit(removeNode(data, sel.key), { type: 'delete', node: byKey.get(sel.key) });
    else commit({ nodes, edges: removeEdge(edges, sel.index) }, { type: 'delete', edge: edges[sel.index] });
    setSel(null);
  };
  /** Adds a step from a template, after (from, port) when given, else in the middle of the view. */
  const addStep = (template, from, port) => {
    const { type, ...fields } = template;
    const key = nextKey(keys, type ?? 'step');
    let at;
    if (from !== undefined) {
      const p = positions.get(from);
      at = { x: p.x + COL_GAP, y: p.y };
    } else {
      at = { x: Math.round((size.w / 2 - v.x) / v.zoom - BOX_W / 2), y: Math.round((size.h / 2 - v.y) / v.zoom - CARD / 2) };
    }
    const node = { ...fields, key, ...freeSpot(positions, at, { w: BOX_W, h: BOX_H }) };
    const edge = from !== undefined ? { from, to: key, ...(port != null ? { fromPort: port } : {}) } : null;
    commit({ nodes: [...nodes, node], edges: edge ? [...edges, edge] : edges }, { type: 'add', node, edge });
    setSel({ type: 'node', key });
  };
  const templateMenu = (from, port) => ({
    items: templates.map((t, i) => ({ key: String(i), label: t.title, icon: t.icon })),
    onClick: ({ key }) => addStep(templates[Number(key)], from, port),
  });

  // ---- viewport: follow the container's size; fit once at the start ----
  useLayoutEffect(() => {
    const el = viewRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = useCallback(() => {
    if (!size.w) return;
    // the places of long edges count too, so no line is cut off at the edge
    const all = new Map(positions);
    bends.forEach((pts, i) => pts.forEach((p, j) => all.set(`bend${i}-${j}`, p)));
    const extra = hasLoop ? 72 + 22 * Math.max(0, loopCount - 1) : 0;
    setView(fitView(boundsOf(all, BOX_W, BOX_H, extra), size.w, size.h, { minZoom: MIN_ZOOM, padding: editable ? 48 : 32 }));
  }, [size.w, size.h, nodes, edges, moved]); // eslint-disable-line react-hooks/exhaustive-deps -- positions follow these
  useEffect(() => {
    if (!view && size.w) fit();
  }, [size.w, view, fit]);
  const v = view ?? { zoom: 1, x: 0, y: 0 };
  const toDiagram = (clientX, clientY) => {
    const r = viewRef.current.getBoundingClientRect();
    return { x: (clientX - r.left - v.x) / v.zoom, y: (clientY - r.top - v.y) / v.zoom };
  };

  const zoomAt = (factor, cx0 = size.w / 2, cy0 = size.h / 2) =>
    setView((cur) => {
      const c = cur ?? v;
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, c.zoom * factor));
      const k = zoom / c.zoom;
      return { zoom, x: cx0 - (cx0 - c.x) * k, y: cy0 - (cy0 - c.y) * k };
    });

  // Ctrl / ⌘ + wheel zooms at the pointer; a plain wheel keeps scrolling the page
  useEffect(() => {
    const el = viewRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  // ---- pointer: the background pans, a step moves, an output dot draws a new link ----
  const nodeUnder = (clientX, clientY) => {
    const el = document.elementFromPoint(clientX, clientY)?.closest('[data-flow-node]');
    return el && viewRef.current?.contains(el) ? el.dataset.flowNode : undefined;
  };
  const onPointerDown = (e, nodeKey) => {
    if (e.button > 0) return;
    const start = { x: e.clientX, y: e.clientY };
    if (nodeKey !== undefined && draggable) {
      drag.current = { type: 'node', key: nodeKey, start, origin: positions.get(nodeKey), moved: false };
    } else if (nodeKey === undefined) {
      drag.current = { type: 'pan', start, origin: { x: v.x, y: v.y }, moved: false };
    } else {
      drag.current = { type: 'click', key: nodeKey, start, moved: false };
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const startLink = (e, from, port) => {
    if (e.button > 0) return;
    e.stopPropagation();
    e.preventDefault();
    drag.current = { type: 'link', from, port, moved: true };
    setLinking({ from, port, ...toDiagram(e.clientX, e.clientY), over: undefined });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    if (d.type === 'link') {
      const over = nodeUnder(e.clientX, e.clientY);
      setLinking((l) => l && { ...l, ...toDiagram(e.clientX, e.clientY), over: over !== l.from ? over : undefined });
      return;
    }
    const dx = e.clientX - d.start.x;
    const dy = e.clientY - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    d.moved = true;
    if (d.type === 'pan') setView({ ...v, x: d.origin.x + dx, y: d.origin.y + dy });
    else if (d.type === 'node') {
      const next = { x: Math.round(d.origin.x + dx / v.zoom), y: Math.round(d.origin.y + dy / v.zoom) };
      setMoved((m) => ({ ...m, [d.key]: next }));
    }
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.type === 'link') {
      const to = linking?.over;
      setLinking(null);
      if (to === undefined) return;
      const edge = { from: d.from, to, ...(d.port != null ? { fromPort: d.port } : {}) };
      if (canConnect && canConnect(edge, data) === false) return;
      const next = connect(edges, edge);
      if (next) commit({ nodes, edges: next }, { type: 'connect', edge });
      return;
    }
    if (d.type === 'node' && d.moved) {
      const pos = moved[d.key];
      if (editable && pos) commit({ nodes: nodes.map((n) => (n.key === d.key ? { ...n, ...pos } : n)), edges }, { type: 'move', key: d.key, ...pos });
      onNodeMove?.(d.key, pos);
    }
    if ((d.type === 'node' || d.type === 'click') && !d.moved) {
      if (editable) setSel({ type: 'node', key: d.key });
      onNodeClick?.(byKey.get(d.key));
    }
    if (d.type === 'pan' && !d.moved) setSel(null);
  };
  const onKeyDown = (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (editable && mod && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (editable && mod && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
      return;
    }
    if (editable && (e.key === 'Delete' || e.key === 'Backspace') && sel) {
      e.preventDefault();
      removeSelected();
      return;
    }
    if (e.key === 'Escape') {
      setSel(null);
      setLinking(null);
      drag.current = null;
      return;
    }
    const step = 40;
    const move = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (move) {
      e.preventDefault();
      setView({ ...v, x: v.x + move[0], y: v.y + move[1] });
    } else if (e.key === '+' || e.key === '=') zoomAt(1.2);
    else if (e.key === '-') zoomAt(1 / 1.2);
    else if (e.key === '0') fit();
  };

  // ---- edges ----
  const edgeTone = (e) => {
    const a = byKey.get(e.from)?.status;
    const b = byKey.get(e.to)?.status;
    if (b === 'running' && (a === 'done' || !a)) return 'running';
    if (a === 'done' && (b === 'done' || b === 'running')) return 'done';
    if (b === 'error' && a === 'done') return 'error';
    return 'idle';
  };
  const STROKE = {
    idle: 'stroke-ink/25 dark:stroke-ink-dark/30',
    done: 'stroke-success dark:stroke-success-light',
    running: 'stroke-primary dark:stroke-primary-light flow-edge-running',
    error: 'stroke-danger dark:stroke-danger-light',
    selected: 'stroke-primary dark:stroke-primary-light',
  };
  const ARROW = {
    idle: 'fill-ink/25 dark:fill-ink-dark/30',
    done: 'fill-success dark:fill-success-light',
    running: 'fill-primary dark:fill-primary-light',
    error: 'fill-danger dark:fill-danger-light',
    selected: 'fill-primary dark:fill-primary-light',
  };
  const markerId = `flow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const linkedOut = new Set(edges.map((e) => `${e.from}\u0000${e.fromPort ?? ''}`));

  const describe = (n) => [n.title, n.status && STATUS[n.status]?.label].filter(Boolean).join(', ');
  const h = history.current;

  return (
    <div
      ref={viewRef}
      role="group"
      aria-label={ariaLabel ?? locale.steps}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => onPointerDown(e)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={cx(
        'relative touch-none overflow-hidden rounded-lg border border-line bg-page outline-none select-none focus-visible:ring-2 focus-visible:ring-primary/30 dark:border-line-dark dark:bg-page-dark',
        linking ? 'cursor-crosshair' : drag.current?.type === 'pan' ? 'cursor-grabbing' : 'cursor-grab',
        className
      )}
      style={{
        height,
        // dotted canvas that moves and scales with the diagram
        backgroundImage: 'radial-gradient(circle, color-mix(in srgb, currentColor 16%, transparent) 1px, transparent 1.2px)',
        backgroundSize: `${20 * v.zoom}px ${20 * v.zoom}px`,
        backgroundPosition: `${v.x}px ${v.y}px`,
      }}
    >
      <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `translate(${v.x}px, ${v.y}px) scale(${v.zoom})` }}>
        <svg className="pointer-events-none absolute top-0 left-0 overflow-visible" width="1" height="1" aria-hidden="true">
          <defs>
            {Object.entries(ARROW).map(([tone, cls]) => (
              <marker key={tone} id={`${markerId}-${tone}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,1 L9,5 L0,9 z" className={cls} />
              </marker>
            ))}
          </defs>
          {edges.map((e, i) => {
            const from = byKey.get(e.from);
            const to = byKey.get(e.to);
            if (!from || !to) return null;
            const a = portOut(from, e.fromPort);
            const b = portIn(to);
            const selected = sel?.type === 'edge' && sel.index === i;
            const tone = selected ? 'selected' : edgeTone(e);
            const forward = b.x - a.x > 24;
            const lane = forward ? loopY : loopY + 22 * loops++;
            // a long edge follows its own places through the columns it crosses (until a step is moved by hand)
            const via = forward && bends.has(i) && !placedByHand(from) && !placedByHand(to) ? bends.get(i) : null;
            const points = via ? [a, ...via.map((p) => ({ x: p.x + BOX_W / 2, y: p.y + CARD / 2 })), b] : null;
            const mid = points ? points[Math.floor(points.length / 2)] : edgeMid(a, b);
            const d = points ? throughPath(points) : edgePath(a, b, { loopY: lane });
            return (
              <g key={i}>
                <path d={d} fill="none" strokeWidth={selected ? 2.5 : 1.75} className={STROKE[tone]} markerEnd={`url(#${markerId}-${tone})`} />
                {editable && (
                  // wide invisible twin: easy to click
                  <path
                    d={d}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={14}
                    style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                    onPointerDown={(ev) => {
                      ev.stopPropagation();
                      setSel({ type: 'edge', index: i });
                      viewRef.current?.focus();
                    }}
                  />
                )}
                {e.label && (
                  <text x={forward ? mid.x : (a.x + b.x) / 2} y={forward ? mid.y - 6 : lane - 6} textAnchor="middle" className="fill-ink/60 text-[11px] dark:fill-ink-dark/60">
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
          {linking &&
            (() => {
              const a = portOut(byKey.get(linking.from), linking.port);
              const target = linking.over !== undefined ? portIn(byKey.get(linking.over)) : { x: linking.x, y: linking.y };
              return (
                <path
                  d={target.x - a.x > 24 ? edgePath(a, target) : `M${a.x},${a.y} L${target.x},${target.y}`}
                  fill="none"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  className="stroke-primary dark:stroke-primary-light"
                />
              );
            })()}
        </svg>

        {nodes.map((n) => {
          const p = positions.get(n.key);
          const st = STATUS[n.status];
          const color = n.color ?? 'primary';
          const outs = outputsOf(n);
          const selected = selectedKey === n.key || (sel?.type === 'node' && sel.key === n.key);
          const target = linking?.over === n.key;
          const interactive = onNodeClick || editable;
          return (
            <div key={n.key} className="absolute" style={{ left: p.x, top: p.y, width: BOX_W }}>
              <div
                data-flow-node={n.key}
                role={interactive ? 'button' : 'img'}
                tabIndex={interactive ? 0 : undefined}
                aria-label={describe(n)}
                aria-pressed={interactive ? selected : undefined}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onPointerDown(e, n.key);
                }}
                onDoubleClick={() => onNodeDoubleClick?.(n)}
                onKeyDown={(e) => {
                  if (interactive && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    e.stopPropagation();
                    if (editable) setSel({ type: 'node', key: n.key });
                    onNodeClick?.(n);
                  }
                }}
                onFocus={() => editable && setSel({ type: 'node', key: n.key })}
                className={cx(
                  'relative mx-auto flex items-center justify-center rounded-xl border bg-surface shadow-sm ring-offset-2 ring-offset-page outline-none dark:bg-surface-dark dark:ring-offset-page-dark',
                  'focus-visible:ring-2 focus-visible:ring-primary',
                  target
                    ? 'border-primary ring-4 ring-primary/25'
                    : selected
                      ? 'border-primary ring-2 ring-primary/30'
                      : n.status === 'running'
                        ? 'border-primary dark:border-primary-light'
                        : n.status === 'error'
                          ? 'border-danger'
                          : 'border-line dark:border-line-dark',
                  n.status === 'waiting' && 'opacity-60',
                  draggable ? 'cursor-grab active:cursor-grabbing' : interactive ? 'cursor-pointer' : 'cursor-default'
                )}
                style={{ width: CARD, height: CARD }}
              >
                <span
                  className="flex size-9 items-center justify-center rounded-lg [&_svg]:size-5"
                  style={{ color: fgVar(color), background: `color-mix(in srgb, ${colorVar(color)} 14%, transparent)` }}
                >
                  {n.icon ?? <span className="text-sm font-semibold">{String(n.title ?? '?').charAt(0)}</span>}
                </span>
                {st && (
                  <span aria-hidden="true" className={cx('absolute -top-1.5 -right-1.5 flex size-[18px] items-center justify-center rounded-full ring-2 ring-page dark:ring-page-dark [&_svg]:size-2.5', st.badge)}>
                    {st.icon}
                  </span>
                )}
                {/* input dot */}
                <span aria-hidden="true" className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rounded-full border border-line bg-surface dark:border-line-dark dark:bg-surface-dark" />
                {/* output dots: in the editor, drag from one to another step to link them */}
                {outs.map((name, i) => (
                  <span
                    key={name ?? i}
                    aria-hidden="true"
                    onPointerDown={editable ? (e) => startLink(e, n.key, name) : undefined}
                    className={cx(
                      'absolute -translate-y-1/2 rounded-full bg-ink/40 dark:bg-ink-dark/50',
                      editable ? '-right-1.5 size-3 cursor-crosshair hover:bg-primary hover:ring-4 hover:ring-primary/20 dark:hover:bg-primary-light' : '-right-1 size-2'
                    )}
                    style={{ top: `${((i + 1) / (outs.length + 1)) * 100}%` }}
                  >
                    {name && <span className="pointer-events-none absolute bottom-full left-3 text-[10px] leading-none whitespace-nowrap text-ink/55 dark:text-ink-dark/55">{name}</span>}
                  </span>
                ))}
              </div>
              {/* + after every output that has no link yet */}
              {editable &&
                outs.map((name, i) =>
                  linkedOut.has(`${n.key}\u0000${name ?? ''}`) ? null : (
                    <div
                      key={`add-${name ?? i}`}
                      className="absolute flex items-center"
                      style={{ left: CARD_X + CARD + 6, top: (CARD * (i + 1)) / (outs.length + 1) - 10 }}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <span aria-hidden="true" className="h-px w-4 bg-ink/25 dark:bg-ink-dark/30" />
                      <Dropdown menu={templateMenu(n.key, name)} trigger={['click']} placement="bottomLeft">
                        <button
                          type="button"
                          aria-label={`${locale.addAfter} ${n.title}${name ? ` (${name})` : ''}`}
                          title={locale.addStep}
                          className="flex size-5 cursor-pointer items-center justify-center rounded-md border border-line bg-surface text-ink/50 transition-colors hover:border-primary hover:text-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/50 dark:hover:text-primary-light [&_svg]:size-3"
                        >
                          <Plus strokeWidth={2.5} />
                        </button>
                      </Dropdown>
                    </div>
                  )
                )}
              <div className="mt-2 px-1 text-center leading-tight">
                <div className="truncate text-[13px] font-semibold">{n.title}</div>
                {n.description && <div className="truncate text-[11px] text-ink/55 dark:text-ink-dark/55">{n.description}</div>}
              </div>
            </div>
          );
        })}
      </div>

      {editable && (
        // editor toolbar: add a step, undo / redo, delete the selection
        <div
          className="absolute top-3 left-3 flex items-center divide-x divide-line overflow-hidden rounded-md border border-line bg-surface shadow-sm dark:divide-line-dark dark:border-line-dark dark:bg-surface-dark"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <Dropdown menu={templateMenu()} trigger={['click']} placement="bottomLeft">
            <button type="button" className={cx(toolButton, 'w-auto gap-1.5 px-2.5 text-sm font-medium')}>
              <Plus />
              {locale.addStep}
            </button>
          </Dropdown>
          <button type="button" title={locale.undo} aria-label={locale.undo} disabled={!h.past.length} onClick={undo} className={toolButton}>
            <Undo2 />
          </button>
          <button type="button" title={locale.redo} aria-label={locale.redo} disabled={!h.future.length} onClick={redo} className={toolButton}>
            <Redo2 />
          </button>
          <button
            type="button"
            title={locale.remove}
            aria-label={locale.remove}
            disabled={!sel}
            onClick={removeSelected}
            className={cx(toolButton, 'hover:text-danger dark:hover:text-danger-light')}
          >
            <Trash2 />
          </button>
        </div>
      )}

      {controls && (
        <div
          className="absolute right-3 bottom-3 flex flex-col divide-y divide-line overflow-hidden rounded-md border border-line bg-surface shadow-sm dark:divide-line-dark dark:border-line-dark dark:bg-surface-dark"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {[
            [locale.zoomIn, <Plus key="i" />, () => zoomAt(1.2)],
            [locale.zoomOut, <Minus key="o" />, () => zoomAt(1 / 1.2)],
            [locale.fit, <Maximize key="f" />, fit],
          ].map(([label, icon, onClick]) => (
            <button key={label} type="button" title={label} aria-label={label} onClick={onClick} className={toolButton}>
              {icon}
            </button>
          ))}
        </div>
      )}

      {/* the same steps as text, for screen readers */}
      <ol className="sr-only">
        {nodes.map((n) => (
          <li key={n.key}>
            {describe(n)}
            {edges
              .filter((e) => e.from === n.key && byKey.has(e.to))
              .map((e) => ` → ${e.label ? `${e.label}: ` : ''}${byKey.get(e.to).title}`)
              .join('')}
          </li>
        ))}
      </ol>
    </div>
  );
}
