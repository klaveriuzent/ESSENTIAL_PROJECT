import { useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, fieldMeta, inkOn } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { treemapLayout, treemapValue } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';
import type { TreemapNode, TreemapTile } from '@klaveriuzent/essential-ui-core/Chart/chartShapes.js';
import { colorAt, formatNumber, textWidth, truncate } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartCommonProps, ChartPartName } from './ChartFrame.tsx';
import type { KeyboardEvent, ReactNode } from 'react';

export type { TreemapNode };

/** Parts of a Treemap chart (classNames / styles keys; data-slot="chart-<part>"). */
export type TreemapPart = ChartPartName;

export interface TreemapProps extends Omit<ChartCommonProps, 'legend'> {
  /**
   * The items: { name, value } each, or groups { name, children: [...] } whose tiles hold their
   * children's. A single root { name, children } is accepted too.
   */
  data?: readonly TreemapNode[] | TreemapNode;
  /** Name and value text inside tiles that are big enough. @default true */
  label?: boolean;
  /** Chart height (px); the width follows the container. @default 320 */
  height?: number;
}

const percentText = (p: number): string => `${Math.round(p * 1000) / 10}%`;

/**
 * Treemap: parts of a whole as rectangles whose areas follow the values, optionally in groups, e.g.
 * spending per category and item. Good for many parts where a Pie would be unreadable.
 * meta.value sets the name and format of the values.
 */
export default function Treemap(props: TreemapProps): ReactNode {
  const {
    data,
    label = true,
    height = 320,
    color,
    meta,
    loading = false,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel = 'Treemap',
    ...rest // id, data-* reach the root element
  } = useComponentProps('Treemap', props);
  const nodes = useMemo<readonly TreemapNode[]>(() => (!data ? [] : Array.isArray(data) ? data : (data as TreemapNode).children ?? [data as TreemapNode]), [data]);
  const total = useMemo(() => nodes.reduce((s, n) => s + treemapValue(n), 0), [nodes]);
  // tiles are keyed by their path ("Group/Item"); the leaves in data order, for the arrow keys
  const [active, setActive] = useState<string | null>(null);
  const leaves = useMemo(() => {
    const out: string[] = [];
    for (const n of nodes) {
      if (treemapValue(n) <= 0) continue;
      const kids = n.children?.filter((c) => treemapValue(c) > 0) ?? [];
      if (kids.length) for (const c of kids) out.push(`${n.name}/${c.name}`);
      else out.push(n.name);
    }
    return out;
  }, [nodes]);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!leaves.length) return;
    const at = active === null ? -1 : leaves.indexOf(active);
    let to: string | null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = leaves[Math.min(leaves.length - 1, at + 1)];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = leaves[Math.max(0, at - 1)];
    else if (e.key === 'Home') to = leaves[0];
    else if (e.key === 'End') to = leaves[leaves.length - 1];
    else if (e.key === 'Escape') to = null;
    else return;
    e.preventDefault();
    setActive(to);
  };

  const vm = fieldMeta(meta, 'value', 'Value');
  const fmt = (v: number): ReactNode => (vm.format ? vm.format(v) : formatNumber(v));
  const grouped = nodes.some((n) => n.children?.length);

  const render = (width: number) => {
    const tiles = treemapLayout(nodes, width, height, { gap: 2, header: 22 });
    const t = active !== null ? tiles.find((x) => x.leaf && x.path.join('/') === active) : undefined;
    const tip = t
      ? {
          x: t.x + t.w / 2,
          y: t.y + t.h / 2,
          title: t.path.join(' / '),
          rows: [{ name: total ? percentText(t.value / total) : '', color: colorAt(t.group, color), value: fmt(t.value) }],
        }
      : null;

    const text = (tile: TreemapTile, ink: string) => {
      if (!label || tile.w < 40 || tile.h < 20) return null;
      const name = truncate(tile.name, tile.w - 12);
      const value = String(vm.format ? vm.format(tile.value) : formatNumber(tile.value, tile.value >= 10000));
      const two = tile.h >= 40 && textWidth(value) <= tile.w - 12;
      return (
        <text x={tile.x + 6} y={tile.y + 15} className="pointer-events-none text-[12px]" style={{ fill: ink }}>
          <tspan className="font-medium">{name}</tspan>
          {two && (
            <tspan x={tile.x + 6} dy={16} className="tabular-nums" fillOpacity={0.85}>
              {value}
            </tspan>
          )}
        </text>
      );
    };


    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {tiles.map((tile) => {
            const fill = colorAt(tile.group, color);
            const key = tile.path.join('/');
            const on = key === active;
            if (!tile.leaf)
              return (
                <g key={key}>
                  <rect x={tile.x} y={tile.y} width={tile.w} height={tile.h} rx={3} style={{ fill }} fillOpacity={0.16} />
                  {tile.h > 44 && tile.w > 40 && (
                    <text x={tile.x + 6} y={tile.y + 15} className="pointer-events-none fill-ink text-[12px] font-semibold dark:fill-ink-dark">
                      {truncate(`${tile.name} · ${String(fmt(tile.value))}`, tile.w - 12)}
                    </text>
                  )}
                </g>
              );
            return (
              <g key={key} onPointerEnter={() => setActive(key)}>
                <rect
                  x={tile.x}
                  y={tile.y}
                  width={tile.w}
                  height={tile.h}
                  rx={3}
                  style={{ fill }}
                  fillOpacity={active === null || on ? 1 : 0.75}
                  strokeWidth={on ? 2 : 0}
                  className="stroke-ink transition-[fill-opacity] duration-150 dark:stroke-ink-dark"
                />
                {text(tile, inkOn(fill, tile.group, color))}
              </g>
            );
          })}
        </svg>
        {tip && <ChartTooltip {...tip} width={width} height={height} />}
      </>
    );
  };

  const rows: ReactNode[][] = [];
  for (const n of nodes) {
    if (n.children?.length) for (const c of n.children) rows.push([`${n.name} / ${c.name}`, fmt(treemapValue(c)), total ? percentText(treemapValue(c) / total) : '']);
    else rows.push([n.name, fmt(treemapValue(n)), total ? percentText(treemapValue(n) / total) : '']);
  }

  return (
    <ChartFrame
      className={className}
      style={style}
      classNames={classNames}
      styles={styles}
      rootProps={rest}
      height={height}
      loading={loading}
      empty={!total}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        tabIndex: 0,
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => setActive(null),
        onFocus: (e) => e.target === e.currentTarget && active === null && setActive(leaves[0] ?? null),
        onBlur: () => setActive(null),
        onKeyDown,
      }}
      table={<DataTable caption={ariaLabel} head={[grouped ? 'Group / Item' : 'Item', vm.name, '%']} rows={rows} />}
    >
      {render}
    </ChartFrame>
  );
}
