import { useMemo, useState } from 'react';
import { ChartFrame, ChartTooltip, DataTable, Legend, fieldMeta, keyboardProps, legendPosition, useHidden } from './ChartFrame.jsx';
import { colorAt, extent, formatNumber, groupSeries, hbarPath, niceTicks, stackSegments, textWidth, truncate } from './chartUtils.js';

const GAP = 2; // surface gap between touching bars and stacked segments

/**
 * Bar chart (horizontal bars). Good for rankings and long
 * category names, e.g. spend per vendor. Categories run top to bottom in data order.
 *
 * @param {object[]} data
 * @param {string} xField          value field (x axis)
 * @param {string} yField          category field (y axis)
 * @param {string} colorField      splits rows into series (alias: seriesField); side by side unless `stack`
 * @param {boolean} stack
 * @param {boolean} label          value at the end of each bar (or each stack's total) when it fits
 * @param {number} maxBarWidth     maximum bar thickness, default 24
 * @param {number} height          default: grows with the number of categories
 * @param {string|string[]} color
 * @param {false|{position}} legend
 * @param {object} meta            { [field]: { alias, formatter } }
 * @param {boolean} loading
 */
export default function Bar({
  data = [],
  xField,
  yField,
  colorField,
  seriesField,
  stack = false,
  label = false,
  maxBarWidth = 24,
  height: heightProp,
  color,
  legend,
  meta,
  loading = false,
  className,
  style,
  'aria-label': ariaLabel = 'Bar chart',
}) {
  const field = colorField ?? seriesField;
  // value on x, category on y: group by the category field
  const { categories, series } = useMemo(() => groupSeries(data, yField, xField, field), [data, xField, yField, field]);
  const [hidden, toggle] = useHidden();
  const [active, setActive] = useState(null);
  const [pointerX, setPointerX] = useState(null);

  const value = fieldMeta(meta, xField);
  const cat = fieldMeta(meta, yField);
  const fmt = (v) => (value.format ? value.format(v) : formatNumber(v));
  const catLabel = (c) => (cat.format ? String(cat.format(c)) : c);

  const all = series.map((s, i) => ({ ...s, name: field ? s.name : value.name, color: colorAt(i, color) }));
  const visible = all.filter((s) => !hidden.has(s.name));
  const stacked = stack ? stackSegments(visible.map((s) => s.values)) : null;
  const domain = stacked ? extent(stacked.flat().flatMap((seg) => (seg ? [seg.lo, seg.hi] : []))) : extent(visible.flatMap((s) => s.values));
  const totals = categories.map((_, i) => visible.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));
  const k = stack ? 1 : Math.max(1, visible.length);
  const height = heightProp ?? Math.max(160, categories.length * Math.min(56, 16 + k * 14) + 40);

  const position = all.length > 1 ? legendPosition(legend) : null;
  const legendNode = position && (
    <Legend items={all} hidden={hidden} onToggle={toggle} className={position === 'top' ? 'mb-3' : 'mt-3'} />
  );

  const draw = (width) => {
    const ticks = niceTicks(domain[0], domain[1]);
    const compact = Math.max(...ticks.map(Math.abs)) >= 10000;
    const tickText = (v) => (value.format ? String(value.format(v)) : formatNumber(v, compact));
    const labelMax = Math.min(Math.max(0, ...categories.map((c) => textWidth(catLabel(c)))), width * 0.35);
    const left = Math.ceil(labelMax) + 12;
    const valueRoom = label ? Math.max(0, ...visible.flatMap((s) => s.values).concat(totals).map((v) => (v == null ? 0 : textWidth(fmt(v))))) + 8 : 0;
    const right = Math.max(12, textWidth(tickText(ticks[ticks.length - 1])) / 2 + 4, valueRoom);
    const top = 4;
    const bottom = 24;
    const plotW = Math.max(0, width - left - right);
    const plotH = Math.max(0, height - top - bottom);
    const lo = ticks[0];
    const hi = ticks[ticks.length - 1];
    const px = (v) => left + ((v - lo) / (hi - lo || 1)) * plotW;
    const zero = px(0);
    const n = categories.length;
    const band = plotH / n;
    const yAt = (i) => top + band * (i + 0.5);
    const t = Math.max(1, Math.min(maxBarWidth, (band * 0.7 - GAP * (k - 1)) / k));
    const groupH = t * k + GAP * (k - 1);

    const bars = [];
    const labels = [];
    visible.forEach((s, j) => {
      s.values.forEach((v, i) => {
        if (v == null) return;
        const by = yAt(i) - groupH / 2 + (stack ? 0 : j * (t + GAP));
        let x0;
        let w;
        let radius = 4;
        let negative = v < 0;
        if (stacked) {
          const seg = stacked[j][i];
          if (!seg) return;
          negative = seg.negative;
          x0 = px(seg.lo);
          w = px(seg.hi) - x0;
          if (!seg.outermost) radius = 0;
          if (!seg.atBaseline) {
            w -= GAP;
            if (!negative) x0 += GAP;
          }
        } else {
          x0 = negative ? px(v) : zero;
          w = Math.abs(px(v) - zero);
          if (label && (k === 1 || t >= 12)) labels.push({ key: `${j}-${i}`, y: by + t / 2, v });
        }
        if (w <= 0) return;
        bars.push(
          <path
            key={`${j}-${i}`}
            d={hbarPath(x0, by, w, t, radius, negative)}
            style={{ fill: s.color }}
            className={active != null && active !== i ? 'opacity-60 transition-opacity' : 'transition-opacity'}
          />
        );
      });
    });
    if (label && stack) totals.forEach((v, i) => v && labels.push({ key: i, y: yAt(i), v }));

    const tip =
      active != null && active < n
        ? {
            x: pointerX ?? Math.min(px(Math.max(0, totals[active])), left + plotW),
            y: yAt(active),
            title: catLabel(categories[active]),
            rows: visible.filter((s) => s.values[active] != null).map((s) => ({ name: s.name, color: s.color, value: fmt(s.values[active]) })),
          }
        : null;

    return (
      <>
        <svg width={width} height={height} className="block" aria-hidden="true">
          {active != null && active < n && <rect x={left} y={top + band * active} width={plotW} height={band} className="fill-ink/5 dark:fill-ink-dark/10" />}
          <g className="text-[12px]">
            {ticks.map((tk) => (
              <g key={tk}>
                <line
                  x1={px(tk)}
                  x2={px(tk)}
                  y1={top}
                  y2={top + plotH}
                  className={tk === 0 ? 'stroke-ink/30 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'}
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text x={px(tk)} y={top + plotH + 16} textAnchor="middle" className="fill-ink/60 tabular-nums dark:fill-ink-dark/60">
                  {tickText(tk)}
                </text>
              </g>
            ))}
            {categories.map((c, i) => (
              <text key={i} x={left - 8} y={yAt(i)} dy="0.32em" textAnchor="end" className="fill-ink/60 dark:fill-ink-dark/60">
                {truncate(catLabel(c), labelMax)}
              </text>
            ))}
          </g>
          <g>{bars}</g>
          <g className="text-[12px]">
            {labels.map((l) => (
              <text
                key={l.key}
                x={l.v < 0 ? px(l.v) - 6 : px(l.v) + 6}
                y={l.y}
                dy="0.32em"
                textAnchor={l.v < 0 ? 'end' : 'start'}
                className="fill-ink/70 tabular-nums dark:fill-ink-dark/70"
              >
                {fmt(l.v)}
              </text>
            ))}
          </g>
          {categories.map((_, i) => (
            <rect
              key={i}
              x={0}
              y={top + band * i}
              width={width}
              height={band}
              fill="transparent"
              onPointerEnter={() => setActive(i)}
              onPointerMove={(e) => setPointerX(e.clientX - e.currentTarget.ownerSVGElement.getBoundingClientRect().left)}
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
          setPointerX(null);
        },
        ...keyboardProps(categories.length, active, (i) => {
          setPointerX(null);
          setActive(i);
        }),
      }}
      table={
        <DataTable
          caption={ariaLabel}
          head={[cat.name, ...all.map((s) => s.name)]}
          rows={categories.map((c, i) => [catLabel(c), ...all.map((s) => (s.values[i] == null ? '' : fmt(s.values[i])))])}
        />
      }
    >
      {draw}
    </ChartFrame>
  );
}
