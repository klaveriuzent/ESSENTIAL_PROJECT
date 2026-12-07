import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots } from '../ConfigProvider/componentProps.ts';
import Empty from '../Empty/Empty.tsx';
import Spin from '../Spin/Spin.tsx';
import { scaleOf, valueAxis } from '@klaveriuzent/essential-ui-core/Chart/chartAxis.js';
import { formatNumber, labelStep, textWidth } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';

/*
 * Parts shared by every chart: root, legend, legend-item, plot (the measured drawing box), axis, tooltip.
 * They carry data-slot="chart" / "chart-<part>", and take classNames / styles from the chart's props.
 * ChartFrame puts the part helper in context so Legend, ChartTooltip, Axes and ChartPart reach it.
 */
const NO_PARTS = slots('chart');
/** Context holding the part helper; ChartFrame fills it (Gantt fills it itself). */
export const ChartParts = createContext(NO_PARTS);

/** An element that is one of the chart parts: <ChartPart part="legend" as="ul" className="...">. */
export function ChartPart({ part, as: Tag = 'div', className, style, children, ...rest }) {
  const slot = useContext(ChartParts);
  return (
    <Tag {...rest} {...slot(part, className, style)}>
      {children}
    </Tag>
  );
}

/** Width of an element, kept up to date with ResizeObserver: charts redraw to fit their container. */
export function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(Math.floor(el.getBoundingClientRect().width));
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** `meta`: { [field]: { alias, formatter } } -> display name and value formatter. */
export function fieldMeta(meta, field, fallbackName = field) {
  const m = meta?.[field] ?? {};
  return { name: m.alias ?? fallbackName, format: typeof m.formatter === 'function' ? m.formatter : null };
}

/** Legend position from the `legend` prop: false hides it, { position: 'bottom' } moves it. */
export const legendPosition = (legend) => (legend === false ? null : legend?.position === 'bottom' ? 'bottom' : 'top');

function Swatch({ shape, color }) {
  return shape === 'line' ? (
    <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: color }} />
  ) : (
    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: color }} />
  );
}

/** Legend items are buttons: clicking one hides or shows that series (colors never shift). */
export function Legend({ items, shape = 'rect', hidden, onToggle, className }) {
  const slot = useContext(ChartParts);
  const itemPart = slot('legend-item');
  return (
    <ul {...slot('legend', cx('flex flex-wrap gap-x-4 gap-y-1 text-xs', className))}>
      {items.map((item) => {
        const off = hidden.has(item.name);
        return (
          <li key={item.name} {...itemPart}>
            <button
              type="button"
              aria-pressed={!off}
              onClick={() => onToggle(item.name)}
              className={cx(
                'inline-flex items-center gap-1.5 rounded px-0.5 text-ink/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/70 dark:hover:text-ink-dark',
                off && 'opacity-40'
              )}
            >
              <Swatch shape={shape} color={item.color} />
              <span className={cx(off && 'line-through')}>{item.label ?? item.name}</span>
              {item.extra != null && <span className="text-ink/65 tabular-nums dark:text-ink-dark/65">{item.extra}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Hover / focus readout. Sits right of the point, or left of it on the right half of the chart, so
 * it never needs measuring. Values lead (strong), series names follow.
 */
export function ChartTooltip({ x, y, width, height, title, rows }) {
  const slot = useContext(ChartParts);
  const flip = x > width / 2;
  const top = Math.min(Math.max(y, 24), Math.max(24, height - 24));
  return (
    <div
      role="presentation"
      {...slot(
        'tooltip',
        'pointer-events-none absolute z-10 min-w-32 rounded-md border border-line bg-surface px-3 py-2 text-xs whitespace-nowrap shadow-lg dark:border-line-dark dark:bg-surface-dark',
        { left: x, top, transform: `translate(${flip ? 'calc(-100% - 12px)' : '12px'}, -50%)` }
      )}
    >
      {title != null && <div className="mb-1 text-ink/65 dark:text-ink-dark/65">{title}</div>}
      <ul className="space-y-0.5">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-2">
            <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: row.color }} />
            <span className="font-semibold text-ink tabular-nums dark:text-ink-dark">{row.value}</span>
            <span className="text-ink/65 dark:text-ink-dark/65">{row.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same data as a table for screen readers: every value is reachable without hovering. */
export function DataTable({ caption, head, rows }) {
  return (
    // the wrapper is what hides it: a <table> ignores the 1px box of sr-only and keeps its full width
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell}</th> : <td key={j}>{cell}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Layout of a chart with axes: margins sized from the tick labels, a y scale, and how many x labels
 * fit. `axis` is a value axis from valueAxis() (chartAxis.js); without it the axis covers
 * `domain` ([min, max] of the plotted values, including 0) with nice ticks.
 */
export function cartesianLayout({ width, height, axis, domain, categories, format, xLabel = (c) => c }) {
  const ax = axis ?? valueAxis(domain);
  const { ticks } = ax;
  const compact = Math.max(...ticks.map(Math.abs)) >= 10000;
  const tickText = (v) => (format ? String(format(v)) : formatNumber(v, compact));
  const left = Math.ceil(Math.max(...ticks.map((t) => textWidth(tickText(t))))) + 12;
  const right = 12;
  const top = 12;
  const bottom = 28;
  const plotW = Math.max(0, width - left - right);
  const plotH = Math.max(0, height - top - bottom);
  const y = scaleOf(ax, top + plotH, top);
  const step = labelStep(categories.length, plotW, Math.max(0, ...categories.map((c) => textWidth(xLabel(c)))));
  return { axis: ax, ticks, tickText, left, right, top, bottom, plotW, plotH, y, step };
}

/**
 * Clip region of the plot area: values outside a set axis range are cut off at its edge. It reaches
 * `pad` px past the top and bottom so a line, dot or column end that sits exactly on the edge stays whole.
 */
export function PlotClip({ id, width, top, plotH, pad = 6 }) {
  return (
    <defs>
      <clipPath id={id}>
        <rect x={0} y={top - pad} width={width} height={plotH + pad * 2} />
      </clipPath>
    </defs>
  );
}

/** Recessive hairline grid, the 0 baseline, y tick labels and (every `step`-th) x labels. */
export function Axes({ layout, categories, xAt, xLabel = (c) => c }) {
  const { ticks, tickText, left, top, plotW, plotH, y, step } = layout;
  const slot = useContext(ChartParts);
  return (
    <g aria-hidden="true" {...slot('axis', 'text-[12px]')}>
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={left}
            x2={left + plotW}
            y1={y(t)}
            y2={y(t)}
            className={t === 0 ? 'stroke-ink/30 dark:stroke-ink-dark/30' : 'stroke-line dark:stroke-line-dark'}
            strokeWidth={1}
            shapeRendering="crispEdges"
          />
          <text x={left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-ink/60 tabular-nums dark:fill-ink-dark/60">
            {tickText(t)}
          </text>
        </g>
      ))}
      {categories.map((c, i) =>
        i % step ? null : (
          <text key={i} x={xAt(i)} y={top + plotH + 18} textAnchor="middle" className="fill-ink/60 dark:fill-ink-dark/60">
            {xLabel(c)}
          </text>
        )
      )}
    </g>
  );
}

/**
 * Outer frame shared by every chart: legend, loading state (keeps the last drawing, dimmed),
 * empty state, and a measured box whose width is passed to `children(width)`.
 * className / style / classNames / styles style the chart parts; rootProps (id, data-*) reach the root.
 */
export function ChartFrame({ className, style, classNames, styles, rootProps, height, loading, empty, legend, children, table, frameProps }) {
  const [ref, width] = useWidth();
  const slot = slots('chart', { className, style, classNames, styles });
  const { className: plotClass, style: plotStyle, ...plotProps } = frameProps ?? {};
  return (
    <ChartParts.Provider value={slot}>
      <div {...rootProps} {...slot('root', 'isolate text-ink dark:text-ink-dark')}>
        {legend?.position === 'top' && legend.node}
        <Spin spinning={!!loading}>
          <div ref={ref} {...plotProps} {...slot('plot', plotClass ?? 'relative', { height, ...plotStyle })}>
            {empty ? (
              <div className="flex h-full items-center justify-center">
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              </div>
            ) : (
              width > 0 && children(width)
            )}
          </div>
        </Spin>
        {legend?.position === 'bottom' && legend.node}
        {!empty && table}
      </div>
    </ChartParts.Provider>
  );
}

/** Hidden-series set + toggle, shared by the legends. */
export function useHidden() {
  const [hidden, setHidden] = useState(() => new Set());
  const toggle = (name) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  return [hidden, toggle];
}

/**
 * Arrow-key navigation over categories for a focusable chart: Left/Right/Home/End move the
 * highlighted point, Esc clears it (Up/Down are left alone so the page still scrolls).
 * Returns props for the focusable element.
 */
export function keyboardProps(count, active, setActive) {
  return {
    tabIndex: 0,
    onFocus: (e) => e.target === e.currentTarget && active == null && count && setActive(0),
    onBlur: () => setActive(null),
    onKeyDown: (e) => {
      if (!count) return;
      const keys = { ArrowRight: 1, ArrowLeft: -1 };
      if (e.key in keys) setActive(Math.min(count - 1, Math.max(0, (active ?? -1) + keys[e.key])));
      else if (e.key === 'Home') setActive(0);
      else if (e.key === 'End') setActive(count - 1);
      else if (e.key === 'Escape') setActive(null);
      else return;
      e.preventDefault();
    },
  };
}
