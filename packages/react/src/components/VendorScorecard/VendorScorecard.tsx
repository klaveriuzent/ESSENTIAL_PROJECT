import { useMemo } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { ArrowDownRight, ArrowUpRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Tiny from '../Chart/Tiny.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { DEFAULT_GRADES, gradeOf, rankVendors, trendOf, weightShares, weightedScore } from '@klaveriuzent/essential-ui-core/VendorScorecard/scoreUtils.js';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, ReactNode } from 'react';
import type { GradeBand, RankedVendor, ScoreCriterion, Scores } from '@klaveriuzent/essential-ui-core/VendorScorecard/scoreUtils.js';

export type { GradeBand, RankedVendor, Scores };

/** Parts of a VendorScorecard (classNames / styles keys; data-slot="vendor-scorecard-<part>"). */
export type VendorScorecardPart =
  | 'root'
  | 'header'
  | 'ring'
  | 'name'
  | 'grade'
  | 'description'
  | 'trend'
  | 'criteria'
  | 'criterion'
  | 'criterion-label'
  | 'bar'
  | 'fill'
  | 'value'
  | 'history';

/** Parts of a VendorScorecard.Compare (data-slot="vendor-scorecard-compare-<part>"). */
export type VendorScorecardComparePart = 'root' | 'table' | 'thead' | 'header-cell' | 'row' | 'cell' | 'best' | 'grade';

/** A scoring criterion; weights in any unit (they are normalized), default 1 each. */
export interface VendorCriterion extends ScoreCriterion {
  /** Unique key, also the key in a vendor's scores */
  key: string;
  /** Name shown (default the key) */
  label?: ReactNode;
  /** Weight in any unit. @default 1 */
  weight?: number;
}

/** One point of a vendor's score history: { period, score } or just the score. */
export type VendorHistoryPoint = { period?: string; score: number } | number;

/** The vendor a VendorScorecard shows. */
export interface VendorScorecardVendor {
  /** Vendor name */
  name?: string;
  /** Line under the name */
  description?: ReactNode;
  /** Score per criterion key, on a 0..max scale */
  scores?: Scores;
  /** Overall score per period, oldest first */
  history?: VendorHistoryPoint[];
}

/** One vendor of a VendorScorecard.Compare. */
export interface VendorScorecardCompareVendor extends VendorScorecardVendor {
  /** Unique key (default the name) */
  key?: Key;
}

export interface VendorScorecardProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<VendorScorecardPart> {
  /** The vendor and its score per criterion */
  vendor?: VendorScorecardVendor;
  /** Criteria and their weights (normalized); criteria without a score are left out. @default [] */
  criteria?: VendorCriterion[];
  /** Top of the criterion scale. @default 5 */
  max?: number;
  /** [minimum score, grade] pairs. @default A ≥ 85, B ≥ 70, C ≥ 55, D */
  grades?: GradeBand[];
  /** Content on the right of the header */
  extra?: ReactNode;
  /** Texts: score, grade, weight, trend, vendor, rank, overall, notScored, best, change(d) */
  locale?: ComponentLocaleProp<'VendorScorecard'>;
}

export interface VendorScorecardCompareProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onSelect'>, PartProps<VendorScorecardComparePart> {
  /** Vendors to compare; sorted from the highest score. @default [] */
  vendors?: VendorScorecardCompareVendor[];
  /** Same as VendorScorecard */
  criteria?: VendorCriterion[];
  /** Same as VendorScorecard. @default 5 */
  max?: number;
  /** Same as VendorScorecard */
  grades?: GradeBand[];
  /** Same as VendorScorecard */
  locale?: ComponentLocaleProp<'VendorScorecard'>;
  /** Makes rows clickable / Enter */
  onSelect?: { onSelect(vendor: RankedVendor<VendorScorecardCompareVendor>): void }['onSelect'];
}

export interface VendorScorecardGradeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The grade letter; nothing shows without it */
  grade?: string | null;
  /** Badge size. @default 'default' */
  size?: 'default' | 'small';
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDownRight, ArrowUpRight };

const DEFAULT_LOCALE: ComponentLocale<'VendorScorecard'> = {
  score: 'Score',
  grade: 'Grade',
  weight: 'Weight',
  trend: 'Trend',
  vendor: 'Vendor',
  rank: 'Rank',
  overall: 'Overall',
  notScored: 'Not scored',
  best: 'Best in this criterion',
  // delta: the change as a number (for the sign); text: the same change formatted for the number locale
  change: (delta, text = String(delta)) => `${delta > 0 ? '+' : ''}${text} since last period`,
  of: (max) => `of ${max}`,
};

// grade colors (with the letter itself always shown)
const GRADE_TONE: Partial<Record<string, string>> = {
  A: 'bg-success/15 text-success-strong dark:text-success-light',
  B: 'bg-primary/12 text-primary-strong dark:text-primary-light',
  C: 'bg-warning/20 text-amber-800 dark:text-warning',
  D: 'bg-danger/12 text-danger-strong dark:text-danger-light',
};
const RING: Partial<Record<string, string>> = { A: 'var(--color-success)', B: 'var(--color-primary)', C: 'var(--color-warning)', D: 'var(--color-danger)' };

const numberText = (v: number, numberLocale: string | undefined, digits = 1, fixed = false): string => {
  try {
    return new Intl.NumberFormat(numberLocale, { maximumFractionDigits: digits, minimumFractionDigits: fixed ? digits : 0 }).format(v);
  } catch {
    return String(v);
  }
};

function GradeBadge({ grade, size = 'default', className, style, ...rest }: VendorScorecardGradeProps) {
  if (!grade) return null;
  return (
    <span
      {...rest}
      className={tw(
        cx(
          'inline-flex items-center justify-center rounded-md font-semibold',
          size === 'small' ? 'h-6 min-w-6 px-1 text-xs' : 'h-8 min-w-8 px-1.5 text-sm',
          GRADE_TONE[grade] ?? 'bg-black/[0.06] dark:bg-white/10'
        ),
        className
      )}
      style={style}
    >
      {grade}
    </span>
  );
}

/** Circular score 0..100 with the number in the middle. */
function ScoreRing({ score, grade, label, numberLocale, slot }: { score: number | null; grade: string | null; label: string; numberLocale: string | undefined; slot: Slot<VendorScorecardPart> }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const filled = score === null ? 0 : (score / 100) * c;
  return (
    <div {...slot('ring', 'relative size-24 shrink-0')} role="img" aria-label={label}>
      <svg viewBox="0 0 80 80" className="size-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" className="stroke-black/[0.07] dark:stroke-white/12" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" strokeLinecap="round" stroke={(grade === null ? undefined : RING[grade]) ?? 'var(--color-secondary)'} strokeDasharray={`${filled} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl leading-none font-semibold tabular-nums">{score === null ? '—' : numberText(score, numberLocale)}</span>
        <span className="text-[11px] text-ink/65 dark:text-ink-dark/65">/ 100</span>
      </span>
    </div>
  );
}

/**
 * One vendor's evaluation: an overall score out of 100 and its grade, the score per criterion with
 * its weight, and the trend over the last periods.
 *
 * @param {{ name, description?, scores: {[criterionKey]: number}, history?: ({period, score}|number)[] }} vendor
 * @param {{ key, label, weight? }[]} criteria   weights in any unit (normalized), default 1 each
 * @param {number} max                          top of the criterion scale (default 5)
 * @param {[number, string][]} grades           [minimum score, grade] pairs (default A ≥ 85, B ≥ 70, C ≥ 55, D)
 * @param {React.ReactNode} extra               content on the right of the header
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, ring, name, grade, description, trend,
 *        criteria, criterion, criterion-label, bar, fill, value, history
 *        (parts carry data-slot="vendor-scorecard-<part>")
 * Defaults for every VendorScorecard can come from <ConfigProvider components={{ VendorScorecard: {...} }}>.
 */
export default function VendorScorecard(props: VendorScorecardProps) {
  const { vendor = {}, criteria = [], max = 5, grades = DEFAULT_GRADES, extra, locale: localeProp, className, style, classNames, styles, ...rest } = useComponentProps('VendorScorecard', props);
  const slot = slots('vendor-scorecard', { className, style, classNames, styles });
  const { ArrowDownRight, ArrowUpRight } = useIcons(ICONS);
  const locale = useComponentLocale('VendorScorecard', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const score = weightedScore(vendor.scores, criteria, max);
  const grade = gradeOf(score, grades);
  const shares = weightShares(criteria);
  const history: { period?: string; score: number }[] = (vendor.history ?? []).map((h) => (typeof h === 'number' ? { score: h } : h));
  const trend = trendOf(history);

  return (
    <section
      aria-label={vendor.name}
      {...rest}
      {...slot('root', 'rounded-lg border border-line bg-surface p-4 text-ink sm:p-5 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}
    >
      <div {...slot('header', 'flex flex-wrap items-center gap-4')}>
        <ScoreRing slot={slot} score={score} grade={grade} numberLocale={numberLocale} label={score === null ? locale.notScored : `${locale.score} ${numberText(score, numberLocale)} / 100, ${locale.grade} ${grade}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 {...slot('name', 'truncate text-base font-semibold')}>{vendor.name}</h3>
            <GradeBadge grade={grade} {...slot('grade')} />
          </div>
          {vendor.description && <p {...slot('description', 'text-sm text-ink/65 dark:text-ink-dark/65')}>{vendor.description}</p>}
          {trend.delta !== null && (
            <p
              {...slot(
                'trend',
                cx('mt-1 inline-flex items-center gap-1 text-sm', trend.delta >= 0 ? 'text-success dark:text-success-light' : 'text-danger dark:text-danger-light')
              )}
            >
              {trend.delta >= 0 ? <ArrowUpRight className="size-4" aria-hidden="true" /> : <ArrowDownRight className="size-4" aria-hidden="true" />}
              {locale.change(trend.delta, numberText(trend.delta, numberLocale))}
            </p>
          )}
        </div>
        {extra}
      </div>

      <dl {...slot('criteria', 'mt-5 grid gap-3')}>
        {criteria.map((c, i) => {
          const v = vendor.scores?.[c.key];
          const has = typeof v === 'number' && Number.isFinite(v);
          return (
            <div key={c.key} {...slot('criterion', 'grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-x-3')}>
              <dt {...slot('criterion-label', 'min-w-0 text-sm')}>
                <div className="truncate">{c.label ?? c.key}</div>
                <div className="text-xs text-ink/65 dark:text-ink-dark/65">
                  {locale.weight} {shares[i]}%
                </div>
              </dt>
              <dd {...slot('bar', 'h-2 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12')} aria-hidden="true">
                {has && <div {...slot('fill', 'h-full rounded-full bg-primary', { width: `${(Math.min(max, Math.max(0, v)) / max) * 100}%` })} />}
              </dd>
              <dd {...slot('value', 'w-14 text-right text-sm font-medium tabular-nums')}>
                {has ? (
                  <>
                    {numberText(v, numberLocale, 1, true)}
                    <span className="text-xs font-normal text-ink/65 dark:text-ink-dark/65"> / {max}</span>
                  </>
                ) : (
                  <span className="text-ink/65 dark:text-ink-dark/65">—</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      {history.length > 1 && (
        <div {...slot('history', 'mt-5 border-t border-line pt-3 dark:border-line-dark')}>
          <div className="mb-1 flex items-center justify-between text-xs text-ink/65 dark:text-ink-dark/65">
            <span>{locale.trend}</span>
            <span>
              {history[0].period} – {history[history.length - 1].period}
            </span>
          </div>
          <Tiny.Area data={history.map((h) => h.score)} height={44} smooth aria-label={`${locale.trend}: ${history.map((h) => `${h.period ?? ''} ${h.score}`).join(', ')}`} />
        </div>
      )}
    </section>
  );
}

/**
 * Several vendors side by side: one row per vendor, one column per criterion, the best value per
 * criterion marked, and the overall score, grade and rank. Best vendor first.
 *
 * @param {{ key, name, scores, history? }[]} vendors
 * @param {{ key, label, weight? }[]} criteria
 * @param {(vendor) => void} onSelect   makes rows clickable (e.g. open the vendor's scorecard)
 * @param {object} classNames / styles   class / style per part: root, table, thead, header-cell, row, cell, best, grade
 *        (parts carry data-slot="vendor-scorecard-compare-<part>")
 * Defaults can come from <ConfigProvider components={{ 'VendorScorecard.Compare': {...} }}>.
 */
function VendorScorecardCompare(props: VendorScorecardCompareProps) {
  const { vendors = [], criteria = [], max = 5, grades = DEFAULT_GRADES, onSelect, locale: localeProp, className, style, classNames, styles, ...rest } = useComponentProps('VendorScorecard.Compare', props);
  const slot = slots('vendor-scorecard-compare', { className, style, classNames, styles });
  const locale = useComponentLocale('VendorScorecard', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const rows = useMemo(() => rankVendors(vendors, criteria, { max, grades }), [vendors, criteria, max, grades]);
  const shares = weightShares(criteria);
  // part props worked out once, not per cell
  const rowProps = slot(
    'row',
    cx('border-b border-line last:border-b-0 dark:border-line-dark', onSelect && 'cursor-pointer outline-none hover:bg-black/[0.025] focus-visible:bg-primary/[0.06] dark:hover:bg-white/[0.04]')
  );
  const cellCache: Record<string, string> = {};
  const cellCls = (base: string) => (cellCache[base] ??= slot.cls('cell', base));
  const cellSty = slot.sty('cell');
  const bestProps = slot('best', 'bg-success/12 font-semibold text-success-strong dark:text-success-light');

  return (
    <div {...rest} {...slot('root', 'relative overflow-x-auto rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}>
      <table {...slot('table', 'w-full border-collapse text-sm')}>
        <thead {...slot('thead', 'border-b border-line bg-page text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70')}>
          <tr>
            <th {...slot('header-cell', 'w-12 px-3 py-2 text-center font-medium')}>{locale.rank}</th>
            <th {...slot('header-cell', 'px-3 py-2 text-left font-medium')}>{locale.vendor}</th>
            {criteria.map((c, i) => (
              <th key={c.key} {...slot('header-cell', 'px-3 py-2 text-right font-medium whitespace-nowrap')}>
                {c.label ?? c.key}
                <div className="text-xs font-normal text-ink/65 dark:text-ink-dark/65">{shares[i]}%</div>
              </th>
            ))}
            <th {...slot('header-cell', 'px-3 py-2 text-right font-medium')}>{locale.overall}</th>
            <th {...slot('header-cell', 'px-3 py-2 text-center font-medium')}>{locale.grade}</th>
            <th {...slot('header-cell', 'w-28 px-3 py-2 text-left font-medium')}>{locale.trend}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((v) => {
            const history = (v.history ?? []).map((h) => (typeof h === 'number' ? h : h.score));
            return (
              <tr
                key={v.key ?? v.name}
                onClick={onSelect ? () => onSelect(v) : undefined}
                onKeyDown={onSelect ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(v)) : undefined}
                tabIndex={onSelect ? 0 : undefined}
                {...rowProps}
              >
                <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-center font-semibold text-ink/65 tabular-nums dark:text-ink-dark/65')} style={cellSty}>{v.rank ?? '—'}</td>
                <th scope="row" data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-left font-medium')} style={cellSty}>
                  {v.name}
                  {v.description && <div className="text-xs font-normal text-ink/65 dark:text-ink-dark/65">{v.description}</div>}
                </th>
                {criteria.map((c) => {
                  const val = v.scores?.[c.key];
                  const best = v.best?.[c.key];
                  return (
                    <td key={c.key} data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-right tabular-nums')} style={cellSty}>
                      {typeof val === 'number' && Number.isFinite(val) ? (
                        <span {...(best ? { ...bestProps, className: tw('rounded px-1.5 py-0.5', bestProps.className) } : { className: 'rounded px-1.5 py-0.5' })} title={best ? locale.best : undefined}>
                          {numberText(val, numberLocale, 1, true)}
                          {best && <span className="sr-only"> ({locale.best})</span>}
                        </span>
                      ) : (
                        <span className="text-ink/65 dark:text-ink-dark/65">—</span>
                      )}
                    </td>
                  );
                })}
                <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-right font-semibold tabular-nums')} style={cellSty}>{v.score === null ? '—' : numberText(v.score, numberLocale)}</td>
                <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-2.5 text-center')} style={cellSty}>
                  <GradeBadge grade={v.grade} size="small" {...slot('grade')} />
                </td>
                <td data-slot="vendor-scorecard-compare-cell" className={cellCls('px-3 py-1')} style={cellSty}>{history.length > 1 ? <Tiny.Line data={history} height={28} tooltip={false} aria-label={`${locale.trend} ${v.name}`} /> : null}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

VendorScorecard.Compare = VendorScorecardCompare;
VendorScorecard.Grade = GradeBadge;
