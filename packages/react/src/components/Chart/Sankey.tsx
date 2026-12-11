import { useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, fieldMeta } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { sankeyLayout, sankeyLinkPath } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';
import { colorAt, formatNumber, textWidth, toNumber, truncate } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { KeyboardEvent, ReactNode } from 'react';

/** Parts of a Sankey chart (classNames / styles keys; data-slot="chart-<part>"). */
export type SankeyPart = ChartPartName;

export interface SankeyProps<T extends object = Record<string, unknown>> extends Omit<ChartCommonProps, 'legend'> {
  /** Flows, one row each: from source to target, with a weight. @default [] */
  data?: readonly T[];
  /** Field of the node a flow starts at. @default 'source' */
  sourceField?: ChartField<T>;
  /** Field of the node a flow goes to. @default 'target' */
  targetField?: ChartField<T>;
  /** Field of the flow's amount (band thickness). @default 'value' */
  weightField?: ChartField<T>;
  /** Width of a node bar (px). @default 12 */
  nodeWidth?: number;
  /** Space between nodes of a column (px). @default 12 */
  nodePadding?: number;
  /** justify: end nodes line up in the last column; left: every node as far left as it can. @default 'justify' */
  nodeAlign?: 'justify' | 'left';
  /** Chart height (px); the width follows the container. @default 360 */
  height?: number;
}

type Hover = { kind: 'link'; index: number } | { kind: 'node'; id: string } | null;

/**
 * Sankey chart: how an amount flows through stages, as bands whose thickness follows the amount, e.g.
 * budget to departments to cost types, or requests to orders to receipts with what drops out on the way.
 * Flows back to an earlier node (a cycle) are left out.
 */
export default function Sankey<T extends object = Record<string, unknown>>(props: SankeyProps<T>): ReactNode {
  const {
    data = [],
    sourceField = 'source' as ChartField<T>,
    targetField = 'target' as ChartField<T>,
    weightField = 'value' as ChartField<T>,
    nodeWidth = 12,
    nodePadding = 12,
    nodeAlign = 'justify',
    height = 360,
    color,
    meta,
    loading = false,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel = 'Sankey chart',
    ...rest // id, data-* reach the root element
  } = useComponentProps('Sankey', props);
  const flows = useMemo(
    () =>
      data.map((d) => {
        const r = d as Record<string, unknown>;
        return { source: String(r[sourceField] ?? ''), target: String(r[targetField] ?? ''), value: toNumber(r[weightField]) ?? 0 };
      }),
    [data, sourceField, targetField, weightField]
  );
  const [hover, setHover] = useState<Hover>(null);

  const wm = fieldMeta(meta, weightField);
  const sm = fieldMeta(meta, sourceField);
  const tm = fieldMeta(meta, targetField);
  const fmt = (v: number): ReactNode => (wm.format ? wm.format(v) : formatNumber(v));
  const text = (v: number): string => String(wm.format ? wm.format(v) : formatNumber(v, v >= 10000));

  // the layout without the width, for the order of the links and the colors of the nodes
  const base = useMemo(() => sankeyLayout(flows, 100, 100, { align: nodeAlign }), [flows, nodeAlign]);
  const ids = base.nodes.map((n) => n.id);
  const colorOf = (id: string) => colorAt(Math.max(0, ids.indexOf(id)), color);
  const kept = base.links.map((l) => l.row);

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!kept.length) return;
    const at = hover?.kind === 'link' ? kept.indexOf(hover.index) : -1;
    let to: number | null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = kept[Math.min(kept.length - 1, at + 1)];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = kept[Math.max(0, at - 1)];
    else if (e.key === 'Home') to = kept[0];
    else if (e.key === 'End') to = kept[kept.length - 1];
    else if (e.key === 'Escape') to = null;
    else return;
    e.preventDefault();
    setHover(to === null ? null : { kind: 'link', index: to });
  };

  const render = (width: number) => {
    const pad = 8;
    const { nodes, links } = sankeyLayout(flows, width, height - pad * 2, { nodeWidth, nodePadding, align: nodeAlign });
    const last = Math.max(0, ...nodes.map((n) => n.depth));
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const lit = (l: { source: string; target: string; row: number }) =>
      hover === null || (hover.kind === 'link' ? hover.index === l.row : hover.id === l.source || hover.id === l.target);

    let tip = null as { x: number; y: number; title: ReactNode; rows: { name: string; color: string; value: ReactNode }[] } | null;
    if (hover?.kind === 'link') {
      const l = links.find((k) => k.row === hover.index);
      if (l) {
        const s = byId.get(l.source)!;
        const t = byId.get(l.target)!;
        tip = {
          x: (s.x1 + t.x0) / 2,
          y: pad + (l.sy + l.ty) / 2 + l.width / 2,
          title: `${l.source} → ${l.target}`,
          rows: [{ name: s.value ? `${Math.round((l.value / s.value) * 1000) / 10}% ${l.source}` : '', color: colorOf(l.source), value: fmt(l.value) }],
        };
      }
    } else if (hover?.kind === 'node') {
      const n = byId.get(hover.id);
      if (n) tip = { x: (n.x0 + n.x1) / 2, y: pad + (n.y0 + n.y1) / 2, title: n.id, rows: [{ name: wm.name, color: colorOf(n.id), value: fmt(n.value) }] };
    }

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          <g transform={`translate(0 ${pad})`}>
            {links.map((l) => {
              const s = byId.get(l.source)!;
              const t = byId.get(l.target)!;
              const on = lit(l);
              return (
                <path
                  key={l.row}
                  d={sankeyLinkPath(s.x1, l.sy, t.x0, l.ty, Math.max(1, l.width))}
                  style={{ fill: colorOf(l.source) }}
                  fillOpacity={hover === null ? 0.3 : on ? 0.55 : 0.1}
                  className="transition-[fill-opacity] duration-150"
                  onPointerEnter={() => setHover({ kind: 'link', index: l.row })}
                />
              );
            })}
            {nodes.map((n) => {
              const right = n.depth < last || last === 0;
              const h = Math.max(1, n.y1 - n.y0);
              const name = n.id;
              const value = text(n.value);
              // labels beside the bar, toward the middle of the chart
              const room = right ? width - n.x1 - 8 : n.x0 - 8;
              const shown = truncate(name, Math.max(0, room - textWidth(value) - 8));
              return (
                <g key={n.id} onPointerEnter={() => setHover({ kind: 'node', id: n.id })}>
                  <rect x={n.x0} y={n.y0} width={n.x1 - n.x0} height={h} rx={2} style={{ fill: colorOf(n.id) }} />
                  {room > 24 && (
                    <text
                      x={right ? n.x1 + 6 : n.x0 - 6}
                      y={(n.y0 + n.y1) / 2}
                      dy="0.32em"
                      textAnchor={right ? 'start' : 'end'}
                      className="pointer-events-none fill-ink text-[12px] dark:fill-ink-dark"
                    >
                      <tspan className="font-medium">{shown}</tspan>
                      <tspan className="fill-ink/65 tabular-nums dark:fill-ink-dark/65"> {value}</tspan>
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={!kept.length}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        tabIndex: 0,
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => setHover(null),
        onFocus: (e) => e.target === e.currentTarget && hover === null && kept.length && setHover({ kind: 'link', index: kept[0] }),
        onBlur: () => setHover(null),
        onKeyDown,
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[sm.name, tm.name, wm.name]}
          rows={base.links.map((l) => [l.source, l.target, fmt(l.value)])}
        />
      }
    >
      {render}
    </ChartFrame>
  );
}
