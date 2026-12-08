import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { ChartParts, ChartTooltip, DataTable, useWidth } from './ChartFrame.tsx';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { colorAt, truncate } from '@klaveriuzent/essential-ui-core/Chart/chartUtils.js';
import { SCALE_PX, dayDate, dayNumber, dependencyPath, ganttRows, headerCells, normalizeTasks, timeRange } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';
import type { ChartPartName, ChartTooltipRow } from './ChartFrame.tsx';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { GanttHeaderCell, GanttScale, GanttTaskDays } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { GanttScale };

/** Parts of a Gantt chart (classNames / styles keys; data-slot="chart-<part>"). */
export type GanttPart = 'root' | 'toolbar' | 'list' | 'plot' | 'tooltip';

/** A Gantt task. */
export interface GanttTask {
  /** Unique id (dependencies refer to it); the name when left out */
  id?: string | number;
  /** Task name */
  name: string;
  /** Start day: 'YYYY-MM-DD' or Date */
  start: Date | string;
  /** Last day (inclusive): 'YYYY-MM-DD' or Date; without it the task is a milestone */
  end?: Date | string;
  /** Progress 0..1 or 0..100 */
  progress?: number;
  /** Group name; grouped tasks get a collapsible summary row */
  group?: string;
  /** Ids of earlier tasks (finish → start arrows) */
  dependencies?: (string | number)[];
  /** Draw as a milestone (a diamond at the start). @default false */
  milestone?: boolean;
  /** Bar color; default: a palette color per group */
  color?: string;
}

/** A task as drawn and passed to onTaskClick: the task's own fields plus s / e (day numbers), days, and progress 0..1 or null. */
export type GanttTaskData<T extends GanttTask = GanttTask> = Omit<T, keyof GanttTaskDays> & GanttTaskDays;

export interface GanttProps<T extends GanttTask = GanttTask> extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<GanttPart> {
  /** Tasks. start / end: 'YYYY-MM-DD' or Date, end inclusive; progress 0..1 or 0..100; dependencies: ids of earlier tasks (finish → start); no end or milestone: true = a milestone. @default [] */
  tasks?: readonly T[];
  /** Zoom (controlled) */
  scale?: GanttScale;
  /** Initial zoom (uncontrolled). @default 'week' */
  defaultScale?: GanttScale;
  /** When the zoom changes */
  onScaleChange?: (scale: GanttScale) => void;
  /** Day / Week / Month and Today buttons. @default true */
  zoomControl?: boolean;
  /** Today line; false hides it. @default the current date */
  today?: Date | string | false;
  /** Row height (px). @default 36 */
  rowHeight?: number;
  /** Width of the task list on the left (px). @default 220 */
  listWidth?: number;
  /** When a task bar or name is clicked (or Enter) */
  onTaskClick?: { f(task: GanttTaskData<T>): void }['f'];
  /** Texts: task, day, week, month, today, start, end, duration(n), progress, milestone, after, zoom, expand, collapse */
  locale?: ComponentLocaleProp<'Gantt'>;
  /** Name for screen readers; up / down arrows move between tasks, left / right fold groups */
  'aria-label'?: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

const DEFAULT_LOCALE = {
  task: 'Task',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  today: 'Today',
  start: 'Start',
  end: 'End',
  duration: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
  progress: 'Progress',
  milestone: 'Milestone',
  after: 'After',
  zoom: 'Zoom',
  expand: 'Expand',
  collapse: 'Collapse',
};

const HEADER = 44; // two header rows of 22px

/**
 * Gantt chart: tasks on a timeline, e.g. a procurement project or a delivery schedule. Tasks can be
 * grouped (collapsible, with a summary bar), show progress, depend on each other (finish-to-start
 * arrows) and be milestones. Zoom by day, week or month; the timeline scrolls sideways.
 *
 * @param {{id, name, start, end?, progress?, group?, dependencies?, milestone?, color?}[]} tasks
 *        start / end: 'YYYY-MM-DD' or Date, end inclusive; progress 0..1 or 0..100
 * @param {'day'|'week'|'month'} scale    controlled zoom; defaultScale for uncontrolled (default 'week')
 * @param {(scale) => void} onScaleChange
 * @param {boolean} zoomControl            Day / Week / Month buttons and a Today button (default true)
 * @param {Date|string|false} today        today line (default: the current date; false hides it)
 * @param {number} rowHeight               default 36
 * @param {number} listWidth               width of the task list on the left (default 220)
 * @param {(task) => void} onTaskClick
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, toolbar, list (task list), plot (the
 *                                        timeline), tooltip (data-slot="chart-<part>")
 * Defaults for every Gantt can come from <ConfigProvider components={{ Gantt: {...} }}>.
 */
export default function Gantt<T extends GanttTask = GanttTask>(props: GanttProps<T>) {
  const {
  tasks = [],
  scale: scaleProp,
  defaultScale = 'week',
  onScaleChange,
  zoomControl = true,
  today: todayProp,
  rowHeight = 36,
  listWidth = 220,
  onTaskClick,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel = 'Gantt chart',
  ...rest // id, data-* reach the root element
  } = useComponentProps('Gantt', props);
  // the chart parts (tooltip, ...) reach the same helper through ChartParts
  const slot = slots<GanttPart | ChartPartName>('chart', { className, style, classNames, styles });
  const { ChevronDown, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Gantt', DEFAULT_LOCALE, localeProp);
  const { lang } = useFormatLocale();
  const [innerScale, setInnerScale] = useState<GanttScale>(defaultScale);
  const scale = scaleProp ?? innerScale;
  const setScale = (s: GanttScale) => {
    if (scaleProp === undefined) setInnerScale(s);
    onScaleChange?.(s);
  };
  const [now] = useState(() => dayNumber(new Date()));
  const today = todayProp === false ? null : todayProp == null ? now : dayNumber(todayProp);
  const list = useMemo(() => normalizeTasks(tasks), [tasks]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const rows = useMemo(() => ganttRows(list, collapsed), [list, collapsed]);
  const [from, to] = useMemo(() => timeRange(list, scale, today), [list, scale, today]);
  const px = SCALE_PX[scale] ?? SCALE_PX.week;
  const xOf = (day: number) => (day - from) * px;
  const timelineW = (to - from) * px;
  const bodyH = rows.length * rowHeight;
  const head = useMemo(() => headerCells(from, to, scale), [from, to, scale]);

  const groups = useMemo(() => [...new Set(list.filter((t) => t.group != null).map((t) => String(t.group)))], [list]);
  const colorOf = (t: GanttTaskData<T>) => t.color ?? colorAt(t.group == null ? 0 : groups.indexOf(String(t.group)), undefined);
  const rowOf = useMemo(() => {
    const m = new Map<GanttTaskDays['id'], number>();
    rows.forEach((r, i) => r.type === 'task' && m.set(r.task.id, i));
    return m;
  }, [rows]);
  const byId = useMemo(() => new Map(list.map((t) => [t.id, t])), [list]);

  const [rootRef, rootW] = useWidth();
  // the timeline fills the pane when the range is shorter than the space
  const svgW = Math.max(timelineW, rootW - listWidth - 1);
  const paneRef = useRef<HTMLDivElement>(null);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [hover, setHover] = useState<number | null>(null); // row index
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null); // { x, y } relative to the root, for the tooltip

  const fmtDate = (day: number, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat(lang ?? 'en-US', { timeZone: 'UTC', ...opts }).format(dayDate(day));

  // start the view at today (or the first task), a little before it
  const scrollTo = (day: number, smooth = false) => {
    const el = paneRef.current;
    if (!el) return;
    const left = Math.max(0, xOf(day) - Math.min(el.clientWidth / 4, px * (scale === 'day' ? 3 : 7)));
    el.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
  };
  useLayoutEffect(() => {
    const anchor = today != null && today >= from && today < to ? today : list[0]?.s;
    if (anchor != null) scrollTo(anchor);
    // re-anchor when the zoom changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  const toggleGroup = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  // ---- tooltip for the hovered / focused row
  const toolbarH = zoomControl ? 40 : 0;
  const row = hover != null ? rows[hover] : null;
  let tip: { x: number; y: number; title: ReactNode; rows: ChartTooltipRow[] } | null = null;
  if (row && hover != null) {
    const s = row.type === 'task' ? row.task.s : row.s;
    const e = row.type === 'task' ? row.task.e : row.e;
    const t = row.type === 'task' ? row.task : null;
    const barEnd = listWidth + xOf(Math.max(e, s + (t?.milestone ? 1 : 0))) - scrollLeft;
    const rowsOut: ChartTooltipRow[] = t?.milestone
      ? [{ name: locale.milestone, color: colorOf(t), value: fmtDate(s) }]
      : [
          { name: locale.start, color: 'transparent', value: fmtDate(s) },
          { name: locale.end, color: 'transparent', value: `${fmtDate(e - 1)} · ${locale.duration(e - s)}` },
        ];
    const progress = row.type === 'task' ? row.task.progress : row.progress;
    if (progress != null) rowsOut.push({ name: locale.progress, color: 'transparent', value: `${Math.round(progress * 100)}%` });
    if (t?.dependencies?.length) {
      rowsOut.push({ name: locale.after, color: 'transparent', value: t.dependencies.map((id) => byId.get(id)?.name ?? id).join(', ') });
    }
    tip = {
      x: pointer?.x ?? Math.min(rootW - 8, Math.max(listWidth, barEnd)),
      y: toolbarH + HEADER + hover * rowHeight + rowHeight / 2,
      title: row.type === 'task' ? row.task.name : row.name,
      rows: rowsOut,
    };
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!rows.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const next = Math.min(rows.length - 1, Math.max(0, (hover ?? -1) + (e.key === 'ArrowDown' ? 1 : -1)));
      setHover(next);
      setPointer(null);
      const r = rows[next];
      scrollTo(r.type === 'task' ? r.task.s : r.s, true);
    } else if ((e.key === 'Enter' || e.key === ' ') && row) {
      if (row.type === 'group') toggleGroup(row.name);
      else onTaskClick?.(row.task);
    } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && row?.type === 'group') {
      if ((e.key === 'ArrowLeft') === row.open) toggleGroup(row.name);
    } else if (e.key === 'Escape') setHover(null);
    else return;
    e.preventDefault();
  };

  const zoomButton = (s: GanttScale) => (
    <button
      key={s}
      type="button"
      aria-pressed={scale === s}
      onClick={() => setScale(s)}
      className={cx(
        'cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary',
        scale === s ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
      )}
    >
      {locale[s]}
    </button>
  );

  const bottomLabel = (c: GanttHeaderCell) =>
    scale === 'day' ? fmtDate(c.from, { day: 'numeric' }) : scale === 'week' ? fmtDate(c.from, { day: 'numeric', month: 'short' }) : fmtDate(c.from, { month: 'short' });
  const topLabel = (c: GanttHeaderCell) => (scale === 'month' ? fmtDate(c.from, { year: 'numeric' }) : fmtDate(c.from, { month: 'long', year: 'numeric' }));

  return (
    <ChartParts.Provider value={slot}>
    <div
      {...rest}
      ref={rootRef}
      role="group"
      aria-label={ariaLabel}
      aria-roledescription="chart"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHover(null)}
      onPointerLeave={() => {
        setHover(null);
        setPointer(null);
      }}
      {...slot(
        'root',
        'relative overflow-hidden rounded-lg border border-line bg-surface text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark'
      )}
    >
      {zoomControl && (
        <div {...slot('toolbar', 'flex h-10 items-center gap-2 border-b border-line px-3 dark:border-line-dark')}>
          <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.zoom}</span>
          <div className="inline-flex rounded-md bg-black/[0.05] p-0.5 dark:bg-white/[0.07]">{(['day', 'week', 'month'] as const).map(zoomButton)}</div>
          {today != null && (
            <button
              type="button"
              onClick={() => scrollTo(today, true)}
              className="ml-auto cursor-pointer rounded-md border border-line px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary dark:border-line-dark dark:hover:text-primary-light"
            >
              {locale.today}
            </button>
          )}
        </div>
      )}

      <div className="flex">
        {/* task list */}
        <div {...slot('list', 'shrink-0 border-r border-line dark:border-line-dark', { width: listWidth })}>
          <div className="flex items-end border-b border-line bg-page px-3 pb-1.5 text-xs font-medium text-ink/65 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/65" style={{ height: HEADER }}>
            {locale.task}
          </div>
          {rows.map((r, i) => {
            const isGroup = r.type === 'group';
            const name = isGroup ? r.name : r.task.name;
            return (
              <div
                key={isGroup ? `g:${r.name}` : `t:${r.task.id}`}
                onPointerEnter={() => {
                  setHover(i);
                  setPointer(null);
                }}
                onClick={() => (isGroup ? toggleGroup(r.name) : onTaskClick?.(r.task))}
                className={cx(
                  'flex cursor-pointer items-center gap-1.5 border-b border-line/60 px-3 text-sm dark:border-line-dark/60',
                  hover === i && 'bg-ink/5 dark:bg-ink-dark/10',
                  isGroup && 'font-semibold'
                )}
                style={{ height: rowHeight }}
                title={name}
              >
                {isGroup ? (
                  <button
                    type="button"
                    aria-label={`${r.open ? locale.collapse : locale.expand}: ${r.name}`}
                    aria-expanded={r.open}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleGroup(r.name);
                    }}
                    className="-ml-1 flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65"
                  >
                    {r.open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                  </button>
                ) : (
                  r.task.group != null && <span className="w-4 shrink-0" />
                )}
                {!isGroup && <span aria-hidden="true" className={cx('size-2 shrink-0', r.task.milestone ? 'rotate-45 rounded-[1px]' : 'rounded-full')} style={{ background: colorOf(r.task) }} />}
                <span className="min-w-0 flex-1 truncate">{truncate(name, listWidth - 48)}</span>
                {isGroup && <span className="shrink-0 text-xs font-normal text-ink/65 tabular-nums dark:text-ink-dark/65">{r.count}</span>}
                {!isGroup && r.task.progress != null && (
                  <span className="shrink-0 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">{Math.round(r.task.progress * 100)}%</span>
                )}
              </div>
            );
          })}
        </div>

        {/* timeline */}
        <div ref={paneRef} {...slot('plot', 'min-w-0 flex-1 overflow-x-auto')} onScroll={(e) => setScrollLeft(e.currentTarget.scrollLeft)}>
          <svg width={svgW} height={HEADER + bodyH} className="block" aria-hidden="true">
            <defs>
              <marker id="gantt-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0L8 4L0 8Z" className="fill-ink/45 dark:fill-ink-dark/50" />
              </marker>
            </defs>
            {/* header */}
            <rect x={0} y={0} width={svgW} height={HEADER} className="fill-page dark:fill-page-dark" />
            {head.top.map((c) => (
              <g key={`t${c.from}`}>
                <line x1={xOf(c.from)} x2={xOf(c.from)} y1={0} y2={HEADER / 2} className="stroke-line dark:stroke-line-dark" shapeRendering="crispEdges" />
                <text x={xOf(c.from) + 6} y={15} className="fill-ink/70 text-[11px] font-medium dark:fill-ink-dark/70">
                  {(c.to - c.from) * px > 60 ? topLabel(c) : ''}
                </text>
              </g>
            ))}
            {head.bottom.map((c) => (
              <g key={`b${c.from}`}>
                {c.weekend && <rect x={xOf(c.from)} y={HEADER} width={px} height={bodyH} className="fill-ink/[0.03] dark:fill-ink-dark/[0.04]" />}
                <line x1={xOf(c.from)} x2={xOf(c.from)} y1={HEADER / 2} y2={HEADER + bodyH} className="stroke-line/70 dark:stroke-line-dark/60" shapeRendering="crispEdges" />
                <text
                  x={xOf(c.from) + ((c.to - c.from) * px) / 2}
                  y={HEADER - 7}
                  textAnchor="middle"
                  className={cx('text-[11px] tabular-nums', c.weekend ? 'fill-ink/35 dark:fill-ink-dark/35' : 'fill-ink/55 dark:fill-ink-dark/55')}
                >
                  {(c.to - c.from) * px >= (scale === 'week' ? 44 : scale === 'month' ? 28 : 18) ? bottomLabel(c) : ''}
                </text>
              </g>
            ))}
            <line x1={0} x2={svgW} y1={HEADER - 0.5} y2={HEADER - 0.5} className="stroke-line dark:stroke-line-dark" />
            <line x1={0} x2={svgW} y1={HEADER / 2} y2={HEADER / 2} className="stroke-line/70 dark:stroke-line-dark/60" shapeRendering="crispEdges" />

            {/* rows: hover band + separators, the full width of the timeline */}
            {rows.map((r, i) => (
              <rect
                key={`r${i}`}
                x={0}
                y={HEADER + i * rowHeight}
                width={svgW}
                height={rowHeight}
                className={hover === i ? 'fill-ink/5 dark:fill-ink-dark/10' : 'fill-transparent'}
                onPointerEnter={() => setHover(i)}
              />
            ))}

            {/* today */}
            {today != null && today >= from && today < to && (
              <g>
                <line x1={xOf(today) + px / 2} x2={xOf(today) + px / 2} y1={HEADER} y2={HEADER + bodyH} strokeWidth={1.5} className="stroke-primary" />
                <circle cx={xOf(today) + px / 2} cy={HEADER} r={3.5} className="fill-primary" />
              </g>
            )}

            {/* dependencies */}
            <g fill="none" strokeWidth={1.25} className="stroke-ink/45 dark:stroke-ink-dark/50">
              {list.flatMap((t) =>
                (t.dependencies ?? []).map((dep) => {
                  const p = byId.get(dep);
                  const ri = rowOf.get(t.id);
                  const pi = rowOf.get(dep);
                  if (!p || ri == null || pi == null) return null;
                  const x1 = xOf(p.milestone ? p.s : p.e) + (p.milestone ? px / 2 + 6 : 0);
                  const x2 = xOf(t.s) + (t.milestone ? px / 2 - 6 : 0);
                  const y1 = HEADER + pi * rowHeight + rowHeight / 2;
                  const y2 = HEADER + ri * rowHeight + rowHeight / 2;
                  return <path key={`${dep}>${t.id}`} d={dependencyPath(x1, y1, x2, y2, rowHeight)} markerEnd="url(#gantt-arrow)" />;
                })
              )}
            </g>

            {/* bars */}
            {rows.map((r, i) => {
              const yMid = HEADER + i * rowHeight + rowHeight / 2;
              if (r.type === 'group') {
                const x = xOf(r.s);
                const w = Math.max(2, (r.e - r.s) * px);
                return (
                  <g key={`gb${r.name}`} className="fill-ink/70 dark:fill-ink-dark/70" onPointerEnter={() => setHover(i)}>
                    <rect x={x} y={yMid - 3} width={w} height={6} rx={1} />
                    <path d={`M${x} ${yMid + 3}v5l5 -5Z`} />
                    <path d={`M${x + w} ${yMid + 3}v5l-5 -5Z`} />
                  </g>
                );
              }
              const t = r.task;
              const c = colorOf(t);
              if (t.milestone) {
                const mx = xOf(t.s) + px / 2;
                return (
                  <g key={`tb${t.id}`} onClick={() => onTaskClick?.(t)} className="cursor-pointer" onPointerEnter={() => setHover(i)}>
                    <rect x={mx - 6} y={yMid - 6} width={12} height={12} rx={2} transform={`rotate(45 ${mx} ${yMid})`} style={{ fill: c }} className="stroke-surface dark:stroke-surface-dark" strokeWidth={2} />
                  </g>
                );
              }
              const x = xOf(t.s);
              const w = Math.max(3, t.days * px - 2);
              const barH = Math.min(20, rowHeight - 14);
              const done = t.progress != null ? w * t.progress : w;
              return (
                <g key={`tb${t.id}`} onClick={() => onTaskClick?.(t)} className="cursor-pointer" onPointerEnter={() => setHover(i)}>
                  <rect x={x + 1} y={yMid - barH / 2} width={w} height={barH} rx={4} style={{ fill: c }} fillOpacity={t.progress != null ? 0.3 : 1} />
                  {t.progress != null && done > 0 && <rect x={x + 1} y={yMid - barH / 2} width={done} height={barH} rx={4} style={{ fill: c }} />}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {tip && <ChartTooltip {...tip} width={rootW} height={toolbarH + HEADER + bodyH} />}

      <DataTable
        caption={ariaLabel}
        head={[locale.task, locale.start, locale.end, locale.progress]}
        rows={list.map((t) => [t.name, fmtDate(t.s), t.milestone ? '' : fmtDate(t.e - 1), t.progress != null ? `${Math.round(t.progress * 100)}%` : ''])}
      />
    </div>
    </ChartParts.Provider>
  );
}
