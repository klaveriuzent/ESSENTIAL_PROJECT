import { useMemo } from 'react';
import { cx } from '../../lib/cx.js';
import { ArrowDownRight, ArrowUpRight } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import Tiny from '../Chart/Tiny.jsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.js';
import { DEFAULT_GRADES, gradeOf, rankVendors, trendOf, weightShares, weightedScore } from './scoreUtils.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowDownRight, ArrowUpRight };

const DEFAULT_LOCALE = {
  score: 'Score',
  grade: 'Grade',
  weight: 'Weight',
  trend: 'Trend',
  vendor: 'Vendor',
  rank: 'Rank',
  overall: 'Overall',
  notScored: 'Not scored',
  best: 'Best in this criterion',
  change: (delta) => `${delta > 0 ? '+' : ''}${delta} since last period`,
  of: (max) => `of ${max}`,
};

// grade colors (with the letter itself always shown)
const GRADE_TONE = {
  A: 'bg-success/15 text-success-strong dark:text-success-light',
  B: 'bg-primary/12 text-primary-strong dark:text-primary-light',
  C: 'bg-warning/20 text-amber-800 dark:text-warning',
  D: 'bg-danger/12 text-danger-strong dark:text-danger-light',
};
const RING = { A: 'var(--color-success)', B: 'var(--color-primary)', C: 'var(--color-warning)', D: 'var(--color-danger)' };

const numberText = (v, numberLocale, digits = 1, fixed = false) => {
  try {
    return new Intl.NumberFormat(numberLocale, { maximumFractionDigits: digits, minimumFractionDigits: fixed ? digits : 0 }).format(v);
  } catch {
    return String(v);
  }
};

function GradeBadge({ grade, size = 'default' }) {
  if (!grade) return null;
  return (
    <span
      className={cx(
        'inline-flex items-center justify-center rounded-md font-semibold',
        size === 'small' ? 'h-6 min-w-6 px-1 text-xs' : 'h-8 min-w-8 px-1.5 text-sm',
        GRADE_TONE[grade] ?? 'bg-black/[0.06] dark:bg-white/10'
      )}
    >
      {grade}
    </span>
  );
}

/** Circular score 0..100 with the number in the middle. */
function ScoreRing({ score, grade, label, numberLocale }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const filled = score === null ? 0 : (score / 100) * c;
  return (
    <div className="relative size-24 shrink-0" role="img" aria-label={label}>
      <svg viewBox="0 0 80 80" className="size-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" className="stroke-black/[0.07] dark:stroke-white/12" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" strokeLinecap="round" stroke={RING[grade] ?? 'var(--color-secondary)'} strokeDasharray={`${filled} ${c}`} />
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
 */
export default function VendorScorecard({ vendor = {}, criteria = [], max = 5, grades = DEFAULT_GRADES, extra, locale: localeProp, className, style }) {
  const { ArrowDownRight, ArrowUpRight } = useIcons(ICONS);
  const locale = useComponentLocale('VendorScorecard', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const score = weightedScore(vendor.scores, criteria, max);
  const grade = gradeOf(score, grades);
  const shares = weightShares(criteria);
  const history = (vendor.history ?? []).map((h) => (typeof h === 'number' ? { score: h } : h));
  const trend = trendOf(history);

  return (
    <section
      className={cx('rounded-lg border border-line bg-surface p-4 text-ink sm:p-5 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark', className)}
      style={style}
      aria-label={vendor.name}
    >
      <div className="flex flex-wrap items-center gap-4">
        <ScoreRing score={score} grade={grade} numberLocale={numberLocale} label={score === null ? locale.notScored : `${locale.score} ${numberText(score, numberLocale)} / 100, ${locale.grade} ${grade}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold">{vendor.name}</h3>
            <GradeBadge grade={grade} />
          </div>
          {vendor.description && <p className="text-sm text-ink/65 dark:text-ink-dark/65">{vendor.description}</p>}
          {trend.delta !== null && (
            <p
              className={cx(
                'mt-1 inline-flex items-center gap-1 text-sm',
                trend.delta >= 0 ? 'text-success dark:text-success-light' : 'text-danger dark:text-danger-light'
              )}
            >
              {trend.delta >= 0 ? <ArrowUpRight className="size-4" aria-hidden="true" /> : <ArrowDownRight className="size-4" aria-hidden="true" />}
              {locale.change(numberText(trend.delta, numberLocale))}
            </p>
          )}
        </div>
        {extra}
      </div>

      <dl className="mt-5 grid gap-3">
        {criteria.map((c, i) => {
          const v = vendor.scores?.[c.key];
          const has = Number.isFinite(v);
          return (
            <div key={c.key} className="grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-x-3">
              <dt className="min-w-0 text-sm">
                <div className="truncate">{c.label ?? c.key}</div>
                <div className="text-xs text-ink/65 dark:text-ink-dark/65">
                  {locale.weight} {shares[i]}%
                </div>
              </dt>
              <dd className="h-2 overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/12" aria-hidden="true">
                {has && <div className="h-full rounded-full bg-primary" style={{ width: `${(Math.min(max, Math.max(0, v)) / max) * 100}%` }} />}
              </dd>
              <dd className="w-14 text-right text-sm font-medium tabular-nums">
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
        <div className="mt-5 border-t border-line pt-3 dark:border-line-dark">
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
 */
function VendorScorecardCompare({ vendors = [], criteria = [], max = 5, grades = DEFAULT_GRADES, onSelect, locale: localeProp, className, style }) {
  const locale = useComponentLocale('VendorScorecard', DEFAULT_LOCALE, localeProp);
  const { numberLocale } = useFormatLocale();
  const rows = useMemo(() => rankVendors(vendors, criteria, { max, grades }), [vendors, criteria, max, grades]);
  const shares = weightShares(criteria);

  return (
    <div className={cx('overflow-x-auto rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark', className)} style={style}>
      <table className="w-full border-collapse text-sm">
        <thead className="border-b border-line bg-page text-ink/70 dark:border-line-dark dark:bg-page-dark dark:text-ink-dark/70">
          <tr>
            <th className="w-12 px-3 py-2 text-center font-medium">{locale.rank}</th>
            <th className="px-3 py-2 text-left font-medium">{locale.vendor}</th>
            {criteria.map((c, i) => (
              <th key={c.key} className="px-3 py-2 text-right font-medium whitespace-nowrap">
                {c.label ?? c.key}
                <div className="text-xs font-normal text-ink/65 dark:text-ink-dark/65">{shares[i]}%</div>
              </th>
            ))}
            <th className="px-3 py-2 text-right font-medium">{locale.overall}</th>
            <th className="px-3 py-2 text-center font-medium">{locale.grade}</th>
            <th className="w-28 px-3 py-2 text-left font-medium">{locale.trend}</th>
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
                className={cx(
                  'border-b border-line last:border-b-0 dark:border-line-dark',
                  onSelect && 'cursor-pointer outline-none hover:bg-black/[0.025] focus-visible:bg-primary/[0.06] dark:hover:bg-white/[0.04]'
                )}
              >
                <td className="px-3 py-2.5 text-center font-semibold text-ink/65 tabular-nums dark:text-ink-dark/65">{v.rank ?? '—'}</td>
                <th scope="row" className="px-3 py-2.5 text-left font-medium">
                  {v.name}
                  {v.description && <div className="text-xs font-normal text-ink/65 dark:text-ink-dark/65">{v.description}</div>}
                </th>
                {criteria.map((c) => {
                  const val = v.scores?.[c.key];
                  const best = v.best?.[c.key];
                  return (
                    <td key={c.key} className="px-3 py-2.5 text-right tabular-nums">
                      {Number.isFinite(val) ? (
                        <span className={cx('rounded px-1.5 py-0.5', best && 'bg-success/12 font-semibold text-success-strong dark:text-success-light')} title={best ? locale.best : undefined}>
                          {numberText(val, numberLocale, 1, true)}
                          {best && <span className="sr-only"> ({locale.best})</span>}
                        </span>
                      ) : (
                        <span className="text-ink/65 dark:text-ink-dark/65">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{v.score === null ? '—' : numberText(v.score, numberLocale)}</td>
                <td className="px-3 py-2.5 text-center">
                  <GradeBadge grade={v.grade} size="small" />
                </td>
                <td className="px-3 py-1">{history.length > 1 ? <Tiny.Line data={history} height={28} tooltip={false} aria-label={`${locale.trend} ${v.name}`} /> : null}</td>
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
