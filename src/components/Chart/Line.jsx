import { useMemo, useState } from 'react';
import { Axes, ChartFrame, ChartTooltip, DataTable, Legend, cartesianLayout, fieldMeta, keyboardProps, legendPosition, useHidden } from './ChartFrame.jsx';
import { colorAt, extent, formatNumber, groupSeries, linePath, segmentsOf } from './chartUtils.js';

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
 * @param {number} height          default 300 (the width follows the container)
 * @param {string|string[]} color  series colors; default: the theme palette (--color-chart-1..8)
 * @param {false|{position}} legend   'top' (default) | 'bottom'; shown for 2+ series
 * @param {object} meta            { [field]: { alias, formatter } }: display name and number format
 * @param {boolean} loading
 */
export default function Line({
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  smooth = false,
  point = false,
  area = false,
  height = 300,
  color,
  legend,
  meta,
  loading = false,
  className,
  style,
  'aria-label': ariaLabel = 'Line chart',
}) {
  const field = colorField ?? seriesField;
  const { categories, series } = useMemo(() => groupSeries(data, xField, yField, field), [data, xField, yField, field]);
  const [hidden, toggle] = useHidden();
  const [active, setActive] = useState(null);
  const [pointerY, setPointerY] = useState(null);

  const y = fieldMeta(meta, yField);
  const x = fieldMeta(meta, xField);
  const fmt = (v) => (y.format ? y.format(v) : formatNumber(v));
  const xLabel = (c) => (x.format ? String(x.format(c)) : c);

  const all = series.map((s, i) => ({ ...s, name: field ? s.name : y.name, color: colorAt(i, color) }));
  const visible = all.filter((s) => !hidden.has(s.name));
  const domain = extent(visible.flatMap((s) => s.values));

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend items={all} shape="line" hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const draw = (width) => {
    const layout = cartesianLayout({ width, height, domain, categories, format: y.format, xLabel });
    const { left, top, plotH, plotW, y: py } = layout;
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i) => left + band * (i + 0.5);
    const zero = py(0);
    const dot = 'stroke-surface dark:stroke-surface-dark';

    const tip =
      active != null && active < n
        ? {
            x: xAt(active),
            y: pointerY ?? top + plotH / 3,
            title: xLabel(categories[active]),
            rows: visible.filter((s) => s.values[active] != null).map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[active]) })),
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          <Axes layout={layout} categories={categories} xAt={xAt} xLabel={xLabel} />
          {tip && <line x1={tip.x} x2={tip.x} y1={top} y2={top + plotH} className="stroke-ink/30 dark:stroke-ink-dark/30" strokeWidth={1} />}
          {visible.map((s) =>
            segmentsOf(s.values).map((run) => {
              const pts = run.map((i) => [xAt(i), py(s.values[i])]);
              const d = linePath(pts, smooth);
              return (
                <g key={`${s.name}-${run[0]}`}>
                  {area && pts.length > 1 && (
                    <path d={`${d}L${pts[pts.length - 1][0]} ${zero}L${pts[0][0]} ${zero}Z`} style={{ fill: s.color }} fillOpacity={0.12} />
                  )}
                  <path d={d} fill="none" style={{ stroke: s.color }} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                  {(point || pts.length === 1) &&
                    pts.map(([px, pyv], p) => <circle key={p} cx={px} cy={pyv} r={4} style={{ fill: s.color }} strokeWidth={2} className={dot} />)}
                </g>
              );
            })
          )}
          {tip &&
            visible.map((s) =>
              s.values[active] == null ? null : (
                <circle key={s.name} cx={tip.x} cy={py(s.values[active])} r={5} style={{ fill: s.color }} strokeWidth={2} className={dot} />
              )
            )}
          {categories.map((_, i) => (
            <rect
              key={i}
              x={left + band * i}
              y={top}
              width={band}
              height={plotH}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={(e) => setPointerY(e.clientY - e.currentTarget.ownerSVGElement.getBoundingClientRect().top)}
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
