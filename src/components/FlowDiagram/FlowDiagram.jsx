import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../lib/cx.js';
import { Check, Clock, Loader2, Maximize, Minus, Plus, X } from '../../lib/icons.jsx';
import { boundsOf, edgeMid, edgePath, fitView, layoutFlowWithBends, throughPath } from './flow.js';

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);
const fgVar = (c) => (THEME.includes(c) ? `var(--fg-${c})` : c);

// node geometry (diagram units): a square card with the label below it, inside a box of BOX_W x BOX_H
const CARD = 56;
const BOX_W = 148;
const BOX_H = 96;
const CARD_X = (BOX_W - CARD) / 2;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;

const STATUS = {
  done: { badge: 'bg-success text-white', icon: <Check strokeWidth={3} />, ring: 'ring-success/50', label: 'done' },
  running: { badge: 'bg-primary text-white', icon: <Loader2 className="animate-spin" strokeWidth={3} />, ring: 'ring-primary', label: 'running' },
  error: { badge: 'bg-danger text-white', icon: <X strokeWidth={3} />, ring: 'ring-danger', label: 'failed' },
  waiting: { badge: 'bg-gray-400 text-white dark:bg-gray-500', icon: <Clock strokeWidth={3} />, ring: 'ring-black/10 dark:ring-white/15', label: 'waiting' },
};

const DEFAULT_LOCALE = { zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit to view', steps: 'Steps', to: 'to' };

/** Output ports of a node: its `outputs` names, or one unnamed port. */
const outputsOf = (node) => (node?.outputs?.length ? node.outputs : [null]);

/**
 * Diagram of steps joined by curved arrows, e.g. an approval route that branches on the amount, or
 * a process (request → order → receipt → invoice) with the state of every step. Laid out left to
 * right on its own; drag the background to pan, Ctrl + wheel or the buttons to zoom, drag a step to
 * move it. Edges that go back (loops) run below the diagram.
 *
 * @param {{key, title, description?, icon?, color?, status?, outputs?, x?, y?}[]} nodes
 *        status: 'done' | 'running' | 'error' | 'waiting'; outputs: names of several output ports
 *        (e.g. ['yes', 'no']) shown on the right of the card; x / y: fixed position instead of the layout
 * @param {{from, to, fromPort?, label?}[]} edges   fromPort: one of the source's outputs
 * @param {number|string} height         default 360
 * @param {boolean} draggable            steps can be moved by dragging (default true)
 * @param {(key, {x, y}) => void} onNodeMove   after a step was dragged to a new place
 * @param {(node) => void} onNodeClick
 * @param {string} selectedKey           highlights one step
 * @param {boolean} controls             zoom / fit buttons (default true)
 * @param {object} locale
 */
export default function FlowDiagram({
  nodes = [],
  edges = [],
  height = 360,
  draggable = true,
  onNodeMove,
  onNodeClick,
  selectedKey,
  controls = true,
  locale: localeProp,
  'aria-label': ariaLabel,
  className,
}) {
  const locale = { ...DEFAULT_LOCALE, ...localeProp };
  const viewRef = useRef(null);
  const [moved, setMoved] = useState({}); // key -> { x, y } after dragging
  const [view, setView] = useState(null); // { zoom, x, y }
  const [size, setSize] = useState({ w: 0, h: 0 });
  const drag = useRef(null);

  // ---- layout ----
  const keys = nodes.map((n) => n.key);
  const { positions: layout, bends } = useMemo(() => layoutFlowWithBends(keys, edges), [nodes, edges]); // eslint-disable-line react-hooks/exhaustive-deps -- keys follow nodes
  const placedByHand = (n) => !!moved[n.key] || (n.x !== undefined && n.y !== undefined);
  const posOf = (n) => moved[n.key] ?? (n.x !== undefined && n.y !== undefined ? { x: n.x, y: n.y } : layout.get(n.key) ?? { x: 0, y: 0 });
  const positions = new Map(nodes.map((n) => [n.key, posOf(n)]));
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  const lowest = Math.max(0, ...[...positions.values()].map((p) => p.y + CARD));
  const loopCount = edges.filter((e) => positions.has(e.from) && positions.has(e.to) && positions.get(e.to).x - positions.get(e.from).x < BOX_W / 2).length;
  const hasLoop = edges.some((e) => positions.has(e.from) && positions.has(e.to) && positions.get(e.to).x <= positions.get(e.from).x);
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
    bends.forEach((pts, i) => pts.forEach((p, j) => all.set(`bend${i}-${j}`, { x: p.x, y: p.y - CARD / 2 + CARD / 2 })));
    setView(fitView(boundsOf(all, BOX_W, BOX_H, hasLoop ? 72 + 22 * Math.max(0, loopCount - 1) : 0), size.w, size.h, { minZoom: MIN_ZOOM }));
  }, [size.w, size.h, nodes, edges, moved]); // eslint-disable-line react-hooks/exhaustive-deps -- positions follow these
  useEffect(() => {
    if (!view && size.w) fit();
  }, [size.w, view, fit]);
  const v = view ?? { zoom: 1, x: 0, y: 0 };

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

  // ---- dragging: the background pans, a step moves ----
  const onPointerDown = (e, nodeKey) => {
    if (e.button > 0) return;
    const start = { x: e.clientX, y: e.clientY };
    if (nodeKey !== undefined && draggable) {
      const p = positions.get(nodeKey);
      drag.current = { type: 'node', key: nodeKey, start, origin: p, moved: false };
    } else if (nodeKey === undefined) {
      drag.current = { type: 'pan', start, origin: { x: v.x, y: v.y }, moved: false };
    } else {
      drag.current = { type: 'click', key: nodeKey, start, moved: false };
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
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
    if (d.type === 'node' && d.moved) onNodeMove?.(d.key, moved[d.key]);
    if ((d.type === 'node' || d.type === 'click') && !d.moved) onNodeClick?.(byKey.get(d.key));
  };
  const onKeyDown = (e) => {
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
  };
  const ARROW = {
    idle: 'fill-ink/25 dark:fill-ink-dark/30',
    done: 'fill-success dark:fill-success-light',
    running: 'fill-primary dark:fill-primary-light',
    error: 'fill-danger dark:fill-danger-light',
  };
  const markerId = `flow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  const describe = (n) => [n.title, n.status && STATUS[n.status]?.label].filter(Boolean).join(', ');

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
        drag.current?.type === 'pan' ? 'cursor-grabbing' : 'cursor-grab',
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
            const tone = edgeTone(e);
            const forward = b.x - a.x > 24;
            const lane = forward ? loopY : loopY + 22 * loops++;
            // a long edge follows its own places through the columns it crosses (until a step is moved by hand)
            const via = forward && bends.has(i) && !placedByHand(from) && !placedByHand(to) ? bends.get(i) : null;
            const points = via ? [a, ...via.map((p) => ({ x: p.x + BOX_W / 2, y: p.y + CARD / 2 })), b] : null;
            const mid = points ? points[Math.floor(points.length / 2)] : edgeMid(a, b);
            return (
              <g key={i}>
                <path d={points ? throughPath(points) : edgePath(a, b, { loopY: lane })} fill="none" strokeWidth={1.75} className={STROKE[tone]} markerEnd={`url(#${markerId}-${tone})`} />
                {e.label && (
                  <text
                    x={forward ? mid.x : (a.x + b.x) / 2}
                    y={forward ? mid.y - 6 : lane - 6}
                    textAnchor="middle"
                    className="fill-ink/60 text-[11px] dark:fill-ink-dark/60"
                  >
                    {e.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {nodes.map((n) => {
          const p = positions.get(n.key);
          const st = STATUS[n.status];
          const color = n.color ?? 'primary';
          const outs = outputsOf(n);
          const selected = selectedKey === n.key;
          return (
            <div key={n.key} className="absolute" style={{ left: p.x, top: p.y, width: BOX_W }}>
              <div
                role={onNodeClick ? 'button' : 'img'}
                tabIndex={onNodeClick ? 0 : undefined}
                aria-label={describe(n)}
                aria-pressed={onNodeClick ? selected : undefined}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onPointerDown(e, n.key);
                }}
                onKeyDown={(e) => {
                  if (onNodeClick && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    e.stopPropagation();
                    onNodeClick(n);
                  }
                }}
                className={cx(
                  'relative mx-auto flex items-center justify-center rounded-xl border bg-surface shadow-sm ring-offset-2 ring-offset-page outline-none dark:bg-surface-dark dark:ring-offset-page-dark',
                  'focus-visible:ring-2 focus-visible:ring-primary',
                  selected ? 'border-primary ring-2 ring-primary/30' : n.status === 'running' ? 'border-primary dark:border-primary-light' : n.status === 'error' ? 'border-danger' : 'border-line dark:border-line-dark',
                  n.status === 'waiting' && 'opacity-60',
                  draggable ? 'cursor-grab active:cursor-grabbing' : onNodeClick ? 'cursor-pointer' : 'cursor-default'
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
                {/* ports */}
                <span aria-hidden="true" className="absolute top-1/2 -left-1 size-2 -translate-y-1/2 rounded-full border border-line bg-surface dark:border-line-dark dark:bg-surface-dark" />
                {outs.map((name, i) => (
                  <span
                    key={name ?? i}
                    aria-hidden="true"
                    className="absolute -right-1 size-2 -translate-y-1/2 rounded-full bg-ink/40 dark:bg-ink-dark/50"
                    style={{ top: `${((i + 1) / (outs.length + 1)) * 100}%` }}
                  >
                    {name && <span className="absolute bottom-full left-2.5 text-[10px] leading-none whitespace-nowrap text-ink/55 dark:text-ink-dark/55">{name}</span>}
                  </span>
                ))}
              </div>
              <div className="mt-2 px-1 text-center leading-tight">
                <div className="truncate text-[13px] font-semibold">{n.title}</div>
                {n.description && <div className="truncate text-[11px] text-ink/55 dark:text-ink-dark/55">{n.description}</div>}
              </div>
            </div>
          );
        })}
      </div>

      {controls && (
        <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-md border border-line bg-surface shadow-sm dark:border-line-dark dark:bg-surface-dark" onPointerDown={(e) => e.stopPropagation()}>
          {[
            [locale.zoomIn, <Plus key="i" />, () => zoomAt(1.2)],
            [locale.zoomOut, <Minus key="o" />, () => zoomAt(1 / 1.2)],
            [locale.fit, <Maximize key="f" />, fit],
          ].map(([label, icon, onClick]) => (
            <button
              key={label}
              type="button"
              title={label}
              aria-label={label}
              onClick={onClick}
              className="flex size-8 cursor-pointer items-center justify-center border-line text-ink/60 transition-colors not-last:border-b hover:bg-black/5 hover:text-ink dark:border-line-dark dark:text-ink-dark/60 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4"
            >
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
