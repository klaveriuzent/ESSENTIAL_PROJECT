import { useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, Legend, fieldMeta, keyboardProps, legendPosition, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { closedPath, labelPlacement, nearestSpoke, radarLayout, radarRadius, ringPath, spokeAngle, spokePoint } from '@klaveriuzent/essential-ui-core/Chart/chartRadar.js';
import type { RadarGridShape } from '@klaveriuzent/essential-ui-core/Chart/chartRadar.js';
import { colorAt, formatNumber, groupSeries, truncate } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartAxisRange, ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ReactNode } from 'react';

export type { RadarGridShape };

/** Parts of a Radar chart (classNames / styles keys; data-slot="chart-<part>"). */
export type RadarPart = ChartPartName;

export interface RadarProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** Category field: one spoke per value (e.g. a scoring criterion), in data order, clockwise from the top */
  xField: ChartField<T>;
  /** Value field */
  yField: ChartField<T>;
  /** One shape per value of this field (e.g. vendor or period); seriesField is accepted too */
  colorField?: ChartField<T>;
  /** Same as colorField */
  seriesField?: ChartField<T>;
  /** Smooth closed curves instead of straight edges. @default false */
  smooth?: boolean;
  /** Fill inside each shape. @default true */
  area?: boolean;
  /** Fill opacity. @default 0.25 */
  areaOpacity?: number;
  /** Dot on every value (the hovered spoke always shows them). @default false */
  point?: boolean;
  /** Grid rings: polygons through the spokes, or circles. @default 'polygon' */
  gridShape?: RadarGridShape;
  /** Value range from the center (min) to the edge (max); values outside are drawn at the edge. @default { zero: true, nice: true } */
  yAxis?: ChartAxisRange;
  /** Chart height (px); the width follows the container. @default 360 */
  height?: number;
}

/**
 * Radar (spider) chart: several measures of one or more things side by side, e.g. a vendor scorecard
 * (price, quality, delivery, service, ...) or the scores of teams. One spoke per category, one shape per
 * series. Hover or use the arrow keys to read a spoke's values; click a legend item to hide a series.
 * Defaults for every Radar can come from <ConfigProvider components={{ Radar: {...} }}>.
 */
export default function Radar<T extends object = Record<string, unknown>>(props: RadarProps<T>) {
  const {
    data = [],
    xField,
    yField,
    colorField,
    seriesField,
    smooth = false,
    area = true,
    areaOpacity = 0.25,
    point = false,
    gridShape = 'polygon',
    yAxis,
    height = 360,
    color,
    legend,
    meta,
    loading = false,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel = 'Radar chart',
    ...rest // id, data-* reach the root element
  } = useComponentProps('Radar', props);
  const field = colorField ?? seriesField;
  const { categories, series } = useMemo(() => groupSeries(data, xField, yField, field), [data, xField, yField, field]);
  const [hidden, toggle] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v: number): ReactNode => (y.format ? y.format(v) : formatNumber(v));
  const xLabel = (c: string): string => (x.format ? String(x.format(c)) : c);

  const all = series.map((s, i) => ({ ...s, name: field ? s.name : y.name, color: colorAt(i, color) }));
  const visible = all.filter((s) => !hidden.has(s.name));
  const axis = valueAxis(
    visible.flatMap((s) => s.values),
    yAxis,
    { count: 5 }
  );
  const n = categories.length;

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && <Legend items={all} shape="rect" hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3 justify-center' : 'mt-3 justify-center'} />;

  const draw = (width: number) => {
    const { cx, cy, radius, labelWidth } = radarLayout(width, height, categories.map(xLabel));
    const at = (v: number, i: number) => spokePoint(cx, cy, radarRadius(v, axis, radius), spokeAngle(i, n));
    const rings = axis.ticks.filter((t) => t > axis.min);
    const dot = 'stroke-surface dark:stroke-surface-dark';
    const tip =
      active != null && active < n
        ? {
            x: pointer?.x ?? at(axis.max, active)[0],
            y: pointer?.y ?? at(axis.max, active)[1],
            title: xLabel(categories[active]),
            rows: visible.filter((s) => s.values[active] != null).map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[active]!) })),
          }
        : null;

    return (
      <>
        <svg
          width={width}
          height={height}
          className="block"
          aria-hidden="true"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - box.left;
            const py = e.clientY - box.top;
            // only inside the chart circle (a little past the edge for the labels)
            if (Math.hypot(px - cx, py - cy) > radius + 24) {
              setActive(null);
              setPointer(null);
              return;
            }
            setPointer({ x: px, y: py });
            setActive(nearestSpoke(px, py, cx, cy, n));
          }}
        >
          {/* grid: rings, spokes, ring values along the top spoke */}
          <g aria-hidden="true" className="text-[11px]">
            {rings.map((t) => (
              <path key={t} d={ringPath(cx, cy, radarRadius(t, axis, radius), n, gridShape)} fill="none" className={t === axis.max ? 'stroke-ink/25 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'} strokeDasharray={t === axis.max ? undefined : '3 3'} />
            ))}
            {categories.map((_, i) => {
              const [ex, ey] = spokePoint(cx, cy, radius, spokeAngle(i, n));
              return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} className={i === active ? 'stroke-ink/40 dark:stroke-ink-dark/40' : 'stroke-line dark:stroke-line-dark'} />;
            })}
            {axis.ticks.map((t) => (
              // just inside each ring, outlined in the surface color so they stay readable over the shapes
              <text key={t} x={cx + 4} y={cy - radarRadius(t, axis, radius)} dy="1.1em" paintOrder="stroke" strokeWidth={3} className="fill-ink/60 stroke-surface tabular-nums dark:fill-ink-dark/60 dark:stroke-surface-dark">
                {y.format ? String(y.format(t)) : formatNumber(t)}
              </text>
            ))}
            {categories.map((c, i) => {
              const l = labelPlacement(cx, cy, radius, spokeAngle(i, n));
              return (
                <text key={c} x={l.x} y={l.y} dy={l.dy} textAnchor={l.anchor} className={i === active ? 'fill-ink text-[12px] font-medium dark:fill-ink-dark' : 'fill-ink/70 text-[12px] dark:fill-ink-dark/70'}>
                  {truncate(xLabel(c), labelWidth)}
                </text>
              );
            })}
          </g>
          {/* one shape per series; a missing value sits at the center */}
          {visible.map((s) => {
            const pts = categories.map((_, i) => at(s.values[i] ?? axis.min, i));
            const d = closedPath(pts, smooth);
            return (
              <g key={s.name} data-series={s.name}>
                <path d={d} style={{ fill: area ? s.color : 'none', stroke: s.color }} fillOpacity={area ? areaOpacity : 0} strokeWidth={2} strokeLinejoin="round" />
                {point && pts.map(([px, py], i) => (s.values[i] == null ? null : <circle key={i} cx={px} cy={py} r={3.5} style={{ fill: s.color }} strokeWidth={1.5} className={dot} />))}
              </g>
            );
          })}
          {active != null &&
            visible.map((s) => {
              const v = s.values[active];
              if (v == null) return null;
              const [px, py] = at(v, active);
              return <circle key={s.name} cx={px} cy={py} r={5} style={{ fill: s.color }} strokeWidth={2} className={dot} />;
            })}
        </svg>
        {tip && tip.rows.length > 0 && <ChartTooltip {...tip} width={width} height={height} />}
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
      empty={!n}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => {
          setActive(null);
          setPointer(null);
        },
        ...keyboardProps(n, active, (i) => {
          setPointer(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[x.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [xLabel(c), ...all.map((s) => (s.values[i] == null ? '' : fmt(s.values[i]!)))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
