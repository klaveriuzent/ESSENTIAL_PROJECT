import { useMemo, useState } from 'react';
import { Axes, ChartFrame, ChartTooltip, DataTable, Legend, cartesianLayout, fieldMeta, keyboardProps, legendPosition, useHidden } from './ChartFrame.jsx';
import { barPath, colorAt, extent, formatNumber, groupSeries, stackValues, textWidth } from './chartUtils.js';

const GAP = 2; // surface gap between touching columns and stacked segments

/**
 * Column chart (vertical bars).
 *
 * @param {object[]} data
 * @param {string} xField          category field (x axis)
 * @param {string} yField          value field (y axis)
 * @param {string} colorField      splits rows into series (alias: seriesField); side by side unless `stack`
 * @param {boolean} stack          stack the series on top of each other
 * @param {number} height          default 300 (the width follows the container)
 * @param {string|string[]} color  series colors; default: the theme palette (--color-chart-1..8)
 * @param {false|{position}} legend   'top' (default) | 'bottom'; shown for 2+ series
 * @param {boolean} label          value above each column (or each stack's total) when it fits
 * @param {object} meta            { [field]: { alias, formatter } }: display name and number format
 * @param {number} maxColumnWidth  default 24
 * @param {boolean} loading
 */
export default function Column({
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  stack = false,
  height = 300,
  color,
  legend,
  label = false,
  meta,
  maxColumnWidth = 24,
  loading = false,
  className,
  style,
  'aria-label': ariaLabel = 'Column chart',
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
  const stacked = stack ? stackValues(visible.map((s) => s.values)) : null;
  const domain = stacked ? extent(stacked.flat().flatMap((seg) => seg ?? [])) : extent(visible.flatMap((s) => s.values));
  const totals = categories.map((_, i) => visible.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend items={all} hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const draw = (width) => {
    const layout = cartesianLayout({ width, height, domain, categories, format: y.format, xLabel });
    const { left, top, plotH, plotW, y: py } = layout;
    const n = categories.length;
    const band = plotW / n;
    const xAt = (i) => left + band * (i + 0.5);
    const k = stack ? 1 : Math.max(1, visible.length);
    const w = Math.max(1, Math.min(maxColumnWidth, (band * 0.7 - GAP * (k - 1)) / k));
    const groupW = w * k + GAP * (k - 1);
    const zero = py(0);

    const bars = [];
    visible.forEach((s, j) => {
      s.values.forEach((v, i) => {
        if (v == null) return;
        const bx = xAt(i) - groupW / 2 + (stack ? 0 : j * (w + GAP));
        let top0;
        let h;
        let radius = 4;
        let negative = v < 0;
        if (stacked) {
          const seg = stacked[j][i];
          if (!seg) return;
          const [lo, hi] = seg;
          negative = hi <= 0;
          top0 = py(hi);
          h = py(lo) - top0;
          const atBaseline = negative ? hi === 0 : lo === 0;
          const outermost = visible.every((other, o) => {
            const os = stacked[o][i];
            return !os || (negative ? os[0] >= lo : os[1] <= hi);
          });
          if (!outermost) radius = 0;
          if (!atBaseline) {
            h -= GAP;
            if (negative) top0 += GAP;
          }
        } else {
          top0 = negative ? zero : py(v);
          h = Math.abs(py(v) - zero);
        }
        if (h <= 0) return;
        bars.push(
          <path
            key={`${j}-${i}`}
            d={barPath(bx, top0, w, h, radius, negative)}
            style={{ fill: s.color }}
            className={active != null && active !== i ? 'opacity-60 transition-opacity' : 'transition-opacity'}
          />
        );
      });
    });

    const labels = [];
    if (label) {
      if (stack) {
        totals.forEach((t, i) => {
          if (!t || textWidth(fmt(t)) > band - 4) return;
          labels.push({ key: i, x: xAt(i), v: t });
        });
      } else {
        visible.forEach((s, j) =>
          s.values.forEach((v, i) => {
            if (v == null || textWidth(fmt(v)) > (k > 1 ? w + GAP : band - 4)) return;
            labels.push({ key: `${j}-${i}`, x: xAt(i) - groupW / 2 + j * (w + GAP) + w / 2, v });
          })
        );
      }
    }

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
          {active != null && active < n && (
            <rect x={left + band * active} y={top} width={band} height={plotH} className="fill-ink/5 dark:fill-ink-dark/10" />
          )}
          <Axes layout={layout} categories={categories} xAt={xAt} xLabel={xLabel} />
          <g>{bars}</g>
          <g className="text-[12px]">
            {labels.map((l) => (
              <text key={l.key} x={l.x} y={l.v < 0 ? py(l.v) + 14 : py(l.v) - 6} textAnchor="middle" className="fill-ink/70 tabular-nums dark:fill-ink-dark/70">
                {fmt(l.v)}
              </text>
            ))}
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
