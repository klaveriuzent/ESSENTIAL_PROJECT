import { useId, useMemo, useState } from 'react';
import { Axes, ChartFrame, ChartTooltip, DataTable, Legend, PlotClip, cartesianLayout, fieldMeta, keyboardProps, legendPosition, useHidden } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { clampTo, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { colorAt, cumulate, formatNumber, groupSeries, linePath, segmentsOf } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import type { ChartAxisRange, ChartCommonProps, ChartField, ChartPartName } from './ChartFrame.tsx';
import type { ReactNode } from 'react';

export type { ChartAxisRange, ChartBarAxisRange, ChartCommonProps, ChartField, ChartFieldMeta, ChartLegend, ChartMeta, ChartPartName } from './ChartFrame.tsx';

/** Parts of a Line chart (classNames / styles keys; data-slot="chart-<part>"). */
export type LinePart = ChartPartName;

export interface LineProps<T extends object = Record<string, unknown>> extends ChartCommonProps {
  /** Data rows. @default [] */
  data?: readonly T[];
  /** x axis field (e.g. month), in data order */
  xField: ChartField<T>;
  /** Value field */
  yField: ChartField<T>;
  /** One line per value of this field; seriesField is accepted too */
  colorField?: ChartField<T>;
  /** Same as colorField */
  seriesField?: ChartField<T>;
  /** Curved line that never overshoots the data. @default false */
  smooth?: boolean;
  /** Dot on every data point (the hovered one always shows). @default false */
  point?: boolean;
  /** Light fill under the line. @default false */
  area?: boolean;
  /** Stack the series (each line sits on the one below; missing values count as 0). @default false */
  stack?: boolean;
  /** Fill opacity of the area. @default 0.2 stacked / 0.12 otherwise */
  areaOpacity?: number;
  /** Value axis range: zero: false fits the axis to the data; min / max fix the ends; values outside are clipped at the plot edge. @default { zero: true, nice: true } */
  yAxis?: ChartAxisRange;
  /** Chart height (px); the width follows the container. @default 300 */
  height?: number;
}

/**
 * Line chart. A missing value breaks the line there.
 *
 * @param {object[]} data
 * @param {string} xField          x axis field (e.g. month), in data order
 * @param {string} yField          value field
 * @param {string} colorField      one line per value of this field (alias: seriesField)
 * @param {boolean} smooth         curved line that never overshoots the data
 * @param {boolean} point          dot on every data point (always shown on the hovered one)
 * @param {boolean} area           light fill under the line
 * @param {boolean} stack          stack the series (each line sits on the one below; missing values count as 0)
 * @param {object} yAxis           value axis range { min, max, zero = true, nice = true }: zero: false fits the axis
 *                                 to the data (a narrow band no longer draws flat); min / max fix the ends.
 *                                 Values outside are clipped at the plot edge (tooltip and table keep them).
 * @param {number} height          default 300 (the width follows the container)
 * @param {string|string[]} color  series colors; default: the theme palette (--color-chart-1..8)
 * @param {false|{position}} legend   'top' (default) | 'bottom'; shown for 2+ series
 * @param {object} meta            { [field]: { alias, formatter } }: display name and number format
 * @param {boolean} loading
 */
export default function Line<T extends object = Record<string, unknown>>(props: LineProps<T>) {
  const {
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  smooth = false,
  point = false,
  area = false,
  stack = false,
  areaOpacity,
  yAxis,
  height = 300,
  color,
  legend,
  meta,
  loading = false,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel = 'Line chart',
  ...rest // id, data-* reach the root element
  } = useComponentProps('Line', props);
  const field = colorField ?? seriesField;
  const { categories, series } = useMemo(() => groupSeries(data, xField, yField, field), [data, xField, yField, field]);
  const [hidden, toggle] = useHidden();
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState<number | null>(null);

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v: number): ReactNode => (y.format ? y.format(v) : formatNumber(v));
  const xLabel = (c: string): string => (x.format ? String(x.format(c)) : c);

  const all = series.map((s, i) => ({ ...s, name: field ? s.name : y.name, color: colorAt(i, color) }));
  const visible = all.filter((s) => !hidden.has(s.name));
  // drawn position of each value: the value itself, or the running total when stacked
  const tops = stack ? cumulate(visible.map((s) => s.values)) : visible.map((s) => s.values);
  const axis = valueAxis(tops.flat(), yAxis);
  const clipId = `chart-clip${useId().replace(/[^\w-]/g, '')}`;
  const fill = areaOpacity ?? (stack ? 0.2 : 0.12);

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend items={all} shape="line" hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const draw = (width: number) => {
    const layout = cartesianLayout({ width, height, axis, categories, format: y.format, xLabel });
    const { left, top, plotH, plotW, y: py } = layout;
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i: number) => left + band * (i + 0.5);
    // the area fills down to 0, or to the axis edge when 0 is outside the range
    const zero = py(clampTo(axis, 0));
    const dot = 'stroke-surface dark:stroke-surface-dark';

    const tip =
      active != null && active < n
        ? {
            x: xAt(active),
            y: pointerY ?? top + plotH / 3,
            title: xLabel(categories[active]),
            rows: visible.filter((s) => s.values[active] != null).map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[active]!) })),
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          <Axes layout={layout} categories={categories} xAt={xAt} xLabel={xLabel} />
          {tip && <line x1={tip.x} x2={tip.x} y1={top} y2={top + plotH} className="stroke-ink/30 dark:stroke-ink-dark/30" strokeWidth={1} />}
          <PlotClip id={clipId} width={width} top={top} plotH={plotH} />
          <g clipPath={`url(#${clipId})`}>
            {visible.map((s, j) => {
              const ys = tops[j];
              // stacked lines never break: a missing value sits on the series below
              const runs = stack ? [ys.map((_, i) => i)] : segmentsOf(s.values);
              return runs.map((run) => {
                const pts = run.map((i): [number, number] => [xAt(i), py(ys[i]!)]);
                const d = linePath(pts, smooth);
                let areaD: string | null = null;
                if (area && pts.length > 1) {
                  const base: [number, number][] = stack && j > 0 ? run.map((i): [number, number] => [xAt(i), py(tops[j - 1][i]!)]).reverse() : [[pts[pts.length - 1][0], zero], [pts[0][0], zero]];
                  areaD = `${d}L${linePath(base, smooth && stack && j > 0).slice(1)}Z`;
                }
                return (
                  <g key={`${s.name}-${run[0]}`}>
                    {areaD && <path d={areaD} style={{ fill: s.color }} fillOpacity={fill} />}
                    <path d={d} fill="none" style={{ stroke: s.color }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                    {(point || pts.length === 1) &&
                      run.map((i, p) =>
                        s.values[i] == null ? null : <circle key={p} cx={pts[p][0]} cy={pts[p][1]} r={4} style={{ fill: s.color }} strokeWidth={2} className={dot} />
                      )}
                  </g>
                );
              });
            })}
            {tip &&
              active != null &&
              visible.map((s, j) =>
                s.values[active] == null ? null : (
                  <circle key={s.name} cx={tip.x} cy={py(tops[j][active]!)} r={5} style={{ fill: s.color }} strokeWidth={2} className={dot} />
                )
              )}
          </g>
          {categories.map((_, i) => (
            <rect
              key={i}
              x={left + band * i}
              y={top}
              width={band}
              height={plotH}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={(e) => setPointerY(e.clientY - e.currentTarget.ownerSVGElement!.getBoundingClientRect().top)}
            />
          ))}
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
      empty={!categories.length}
      legend={position && { position, node: legendNode }}
      frameProps={{
        role: 'group',
        'aria-label': ariaLabel,
        'aria-roledescription': 'chart',
        className: 'relative rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        onPointerLeave: () => {
          setActive(null);
          setPointerY(null);
        },
        ...keyboardProps(categories.length, active, (i) => {
          setPointerY(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[x.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [xLabel(c), ...all.map((s) => (s.values[i] == null ? '' : fmt(s.values[i])))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
