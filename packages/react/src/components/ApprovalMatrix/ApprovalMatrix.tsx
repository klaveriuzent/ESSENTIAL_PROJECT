import { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, Trash2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import Checkbox from '../Checkbox/Checkbox.tsx';
import CurrencyInput from '../CurrencyInput/CurrencyInput.tsx';
import { formatAmount } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { FormItemContext } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import Input from '../Input/Input.tsx';
import Select from '../Select/Select.tsx';
import Tag from '../Tag/Tag.tsx';
import TagInput from '../TagInput/TagInput.tsx';
import { DIMENSIONS, appendBand, matchApprovalMatrix, move, newKey, normalizeMatrix, validateApprovalMatrix } from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';
import type { HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FormItemContextValue } from '../Form/context.ts';
import type {
  ApprovalBand,
  ApprovalDimension,
  ApprovalDocument,
  ApprovalMatrix as ApprovalMatrixValue,
  ApprovalMatrixInput,
  ApprovalMatrixIssue,
  ApprovalRule,
  ApprovalStep,
} from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';

// the normalized parts get an ApprovalMatrix prefix (ApprovalStep is ApprovalFlow's step type)
export type {
  ApprovalBand as ApprovalMatrixBand,
  ApprovalBandInput,
  ApprovalDimension,
  ApprovalDocument,
  ApprovalLevel,
  ApprovalMatch,
  ApprovalMatrix as ApprovalMatrixValue,
  ApprovalMatrixInput,
  ApprovalMatrixIssue,
  ApprovalRule as ApprovalMatrixRule,
  ApprovalRuleInput,
  ApprovalStep as ApprovalMatrixStep,
  ApprovalStepInput,
  Approver,
} from '@klaveriuzent/essential-ui-core/ApprovalMatrix/approvalMatrix.js';

/** Parts of an ApprovalMatrix (classNames / styles keys; data-slot="approval-matrix-<part>"). */
export type ApprovalMatrixPart = 'root' | 'rule' | 'header' | 'band' | 'range' | 'steps' | 'step' | 'issues' | 'add-band' | 'add-rule' | 'empty';

/** A choice of a rule condition: a plain value or { label, value }. */
export type ApprovalMatrixOption = string | { label: ReactNode; value: string | number };

export interface ApprovalMatrixProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'className' | 'style' | 'children'>,
    PartProps<ApprovalMatrixPart> {
  /** The matrix (JSON-serializable). A band holds amounts over from up to and including to (the first band includes from); to: null = no upper limit */
  value?: ApprovalMatrixInput;
  /** The starting matrix when value is not controlled (same shape as value) */
  defaultValue?: ApprovalMatrixInput;
  /** Every edit, with the whole matrix (normalized, every part has a key) */
  onChange?: (value: ApprovalMatrixValue) => void;
  /** Choices per rule condition. A condition can be edited only when it has choices; rules can then be added and removed. Also used for labels when read-only */
  dimensions?: Partial<Record<ApprovalDimension, ApprovalMatrixOption[]>>;
  /** A document whose rule and band are marked "Applies" */
  highlight?: ApprovalDocument;
  /** Shown as text, without inputs or buttons. @default false */
  readOnly?: boolean;
  /** All inputs and buttons disabled. @default false */
  disabled?: boolean;
  /** Money prefix; default from the ConfigProvider locale, else "Rp" */
  currency?: string;
  /** Decimal places of amounts. @default 0 */
  precision?: number;
  /** Own amount format (replaces currency / precision) */
  formatter?: (amount: number) => string;
  /** Group name for screen readers. @default locale.matrix */
  'aria-label'?: string;
  /** Texts: band labels (upTo, over, between), buttons, placeholders, dimensions / anyValue per condition, and issues.<code> per problem (functions get { from, to, index }) */
  locale?: ComponentLocaleProp<'ApprovalMatrix'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, Trash2, X };

const DEFAULT_LOCALE = {
  matrix: 'Approval matrix',
  bands: 'Amount bands',
  amount: 'Amount',
  approvers: 'Approvers',
  from: 'Over',
  to: 'Up to',
  noLimit: 'No limit',
  anyAmount: 'Any amount',
  upTo: (a) => `Up to ${a}`,
  over: (a) => `Over ${a}`,
  between: (a, b) => `Over ${a} up to ${b}`,
  addBand: 'Add amount band',
  removeBand: (range) => `Remove band ${range}`,
  moveUp: (range) => `Move band ${range} up`,
  moveDown: (range) => `Move band ${range} down`,
  addStep: 'Step',
  addStepFor: (range) => `Add a step to band ${range}`,
  step: (n) => `Step ${n}`,
  stepTitle: (n) => `Step ${n}: role`,
  stepApprovers: (n) => `Step ${n}: approvers`,
  removeStep: (n) => `Remove step ${n}`,
  stepEarlier: (n) => `Move step ${n} earlier`,
  stepLater: (n) => `Move step ${n} later`,
  titlePlaceholder: 'Role, e.g. Manager',
  approverPlaceholder: 'Name, then Enter',
  anyOne: 'Any one of them',
  parallel: 'All, in parallel',
  noSteps: 'No approval needed',
  applies: 'Applies',
  allDocuments: 'All documents',
  addRule: 'Add rule',
  removeRule: 'Remove rule',
  empty: 'No rules yet',
  dimensions: { type: 'Document type', costCenter: 'Cost center', category: 'Category' },
  anyValue: { type: 'Any type', costCenter: 'Any cost center', category: 'Any category' },
  issues: {
    'from-missing': 'Enter the lower limit',
    range: 'The upper limit must be above the lower limit',
    'open-middle': 'Only the last band can be without an upper limit',
    gap: ({ from, to }) => `Gap: amounts over ${from} up to ${to} have no band`,
    overlap: ({ from, to }) => `Overlaps the band before (${from} – ${to})`,
    start: ({ to }) => `Amounts below ${to} have no band`,
    end: ({ to }) => `Amounts over ${to} have no band`,
    'no-steps': 'No approver: documents in this band are approved right away',
    'step-empty': ({ index }) => `Step ${index} needs a role or an approver`,
    'no-bands': 'Add at least one amount band',
    duplicate: 'A rule above has the same conditions, so this one is never used',
  },
} satisfies ComponentLocale<'ApprovalMatrix'>;

const NO_ITEM: FormItemContextValue = {};
const optionsOf = (opts: ApprovalMatrixOption[] | undefined): Array<{ label: ReactNode; value: string | number }> => (opts ?? []).map((o) => (typeof o === 'object' ? o : { label: String(o), value: String(o) }));
const muted = 'text-ink/65 dark:text-ink-dark/65';
const ISSUE_TEXT: Record<ApprovalMatrixIssue['level'], string> = { error: 'text-danger-strong dark:text-danger-light', warning: 'text-amber-700 dark:text-warning' };

/**
 * Editor and viewer of approval rules: amount bands (rows) with the approval steps for each
 * (Supervisor, then Manager, then Director...), optionally split by document type, cost center or
 * category. Gaps, overlaps and other problems show inline. Pair it with resolveApprovalMatrix() to
 * get ApprovalFlow items for a document before it is submitted.
 *
 * @param {{rules: {key?, label?, match?: {type?, costCenter?, category?}, bands: {key?, from, to, steps: {key?, title, approvers?: ({name, description?, avatar?}|string)[], mode?: 'all'|'any'}[]}[]}[]}} value / defaultValue
 *        JSON-serializable. A band covers amounts over `from` up to and including `to` (the first band
 *        includes its from); to: null = no upper limit. Steps run in order; the approvers of one step
 *        decide in parallel: all of them (mode 'all') or any one of them ('any'). A match value may be a
 *        string or an array; left out = any. Without named approvers the step title (role) is the approver.
 * @param {(value) => void} onChange          every edit, with the whole (normalized) matrix
 * @param {{type?, costCenter?, category?}} dimensions   choices per condition ((string|{label,value})[]);
 *        a condition can be edited only when it has choices, and rules can be added / removed then
 * @param {{type?, amount?, costCenter?, category?}} highlight   marks the rule and band this document falls in
 * @param {boolean} readOnly                  show as text, without inputs or buttons
 * @param {boolean} disabled
 * @param {string} currency                   prefix of amounts; default from the ConfigProvider locale, else "Rp"
 * @param {number} precision                  decimal places of amounts, default 0
 * @param {(amount) => string} formatter      own amount format (overrides currency / precision)
 * @param {object} locale                     override texts (see DEFAULT_LOCALE; issues.* per problem code)
 * @param {object} classNames / styles        class / style per part: root, rule, header, band, range, steps, step,
 *        issues, add-band, add-rule, empty (parts carry data-slot="approval-matrix-<part>")
 * Defaults for every ApprovalMatrix can come from <ConfigProvider components={{ ApprovalMatrix: {...} }}>.
 */
export default function ApprovalMatrix(props: ApprovalMatrixProps) {
  const {
  value,
  defaultValue,
  onChange,
  dimensions,
  highlight,
  readOnly = false,
  disabled = false,
  currency: currencyProp,
  precision = 0,
  formatter,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest
  } = useComponentProps('ApprovalMatrix', props);
  const slot = slots('approval-matrix', { className, style, classNames, styles });
  const { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, Trash2, X } = useIcons(ICONS);
  const locale = useComponentLocale('ApprovalMatrix', DEFAULT_LOCALE, localeProp);
  const [inner, setInner] = useState<ApprovalMatrixInput>(() => defaultValue ?? { rules: [{ key: 'r0', match: {}, bands: [{ key: 'r0-b0', from: 0, to: null, steps: [] }] }] });
  const current = value !== undefined ? value : inner;
  const matrix = useMemo(() => normalizeMatrix(current), [current]);
  const issues = useMemo(() => validateApprovalMatrix(matrix), [matrix]);
  const hit = useMemo(() => (highlight ? matchApprovalMatrix(matrix, highlight) : null), [matrix, highlight]);

  const fmt = useFormatLocale();
  const currency = currencyProp === undefined ? (fmt.currencySymbol ?? 'Rp') : currencyProp;
  const sep = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const money = (n: number): string => (formatter ? formatter(n) : `${currency ? `${currency} ` : ''}${formatAmount(n, { precision, ...sep })}`);
  const rangeText = (b: ApprovalBand, i: number): string => {
    if (b.from === null) return b.to === null ? '…' : locale.upTo(money(b.to));
    if (i === 0 && b.from === 0) return b.to === null ? locale.anyAmount : locale.upTo(money(b.to));
    return b.to === null ? locale.over(money(b.from)) : locale.between(money(b.from), money(b.to));
  };
  const issueText = (issue: ApprovalMatrixIssue): string => {
    const t = locale.issues?.[issue.code] ?? DEFAULT_LOCALE.issues[issue.code] ?? issue.code;
    if (typeof t !== 'function') return t;
    const p = issue.params ?? {};
    return t({ from: p.from == null ? '' : money(p.from), to: p.to == null ? '' : money(p.to), index: (p.index ?? 0) + 1 });
  };

  const editable = !readOnly;
  const dims = DIMENSIONS.filter((d) => dimensions?.[d]);
  const canEditRules = editable && dims.length > 0;

  // ---- updates (always on the normalized matrix) ----
  const set = (next: ApprovalMatrixValue) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };
  const setRules = (fn: (rules: ApprovalRule[]) => ApprovalRule[]) => set({ ...matrix, rules: fn(matrix.rules) });
  const setRule = (rk: string, fn: (rule: ApprovalRule) => ApprovalRule) => setRules((rules) => rules.map((r) => (r.key === rk ? fn(r) : r)));
  const setBands = (rk: string, fn: (bands: ApprovalBand[]) => ApprovalBand[]) => setRule(rk, (r) => ({ ...r, bands: fn(r.bands) }));
  const setBand = (rk: string, bk: string, fn: (band: ApprovalBand) => ApprovalBand) => setBands(rk, (bands) => bands.map((b) => (b.key === bk ? fn(b) : b)));
  const setSteps = (rk: string, bk: string, fn: (steps: ApprovalStep[]) => ApprovalStep[]) => setBand(rk, bk, (b) => ({ ...b, steps: fn(b.steps) }));
  const setStep = (rk: string, bk: string, sk: string, patch: Partial<ApprovalStep>) => setSteps(rk, bk, (steps) => steps.map((s) => (s.key === sk ? { ...s, ...patch } : s)));

  const labelOf = (d: ApprovalDimension, v: string): ReactNode => optionsOf(dimensions?.[d]).find((o) => String(o.value) === String(v))?.label ?? v;

  const conditions = (rule: ApprovalRule) => {
    if (canEditRules) {
      return (
        <div className="flex flex-wrap items-center gap-2">
          {dims.map((d) => (
            <Select
              key={d}
              mode="multiple"
              size="small"
              className="w-52"
              options={optionsOf(dimensions?.[d])}
              value={rule.match[d] ?? []}
              placeholder={locale.anyValue?.[d]}
              aria-label={locale.dimensions?.[d]}
              disabled={disabled}
              onChange={(v: Array<string | number> | undefined) =>
                setRule(rule.key, (r) => {
                  const match = { ...r.match };
                  if (v?.length) match[d] = v.map(String);
                  else delete match[d];
                  return { ...r, match };
                })
              }
            />
          ))}
        </div>
      );
    }
    const used = DIMENSIONS.filter((d) => rule.match[d]?.length);
    if (!used.length) return <span className="text-sm font-medium">{locale.allDocuments}</span>;
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        {used.map((d) => (
          <span key={d} className="inline-flex flex-wrap items-center gap-1">
            <span className={muted}>{locale.dimensions?.[d]}:</span>
            {(rule.match[d] ?? []).map((v) => (
              <Tag key={v} color="processing">
                {labelOf(d, v)}
              </Tag>
            ))}
          </span>
        ))}
      </div>
    );
  };

  const stepsView = (band: ApprovalBand) => {
    if (!band.steps.length) return <span className={cx('text-sm', muted)}>{locale.noSteps}</span>;
    return (
      <ol {...slot('steps', 'flex flex-wrap items-center gap-1.5')}>
        {band.steps.map((s, i) => (
          <li key={s.key} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink/45 dark:text-ink-dark/45" />}
            <div {...slot('step', 'flex items-start gap-2 rounded-md border border-line bg-surface px-2 py-1 text-sm dark:border-line-dark dark:bg-surface-dark')}>
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary-strong dark:bg-primary/25 dark:text-primary-light" aria-hidden="true">
                {i + 1}
              </span>
              <span className="sr-only">{locale.step(i + 1)}: </span>
              <div className="min-w-0">
                <div className="font-medium">{s.title || s.approvers.map((a) => a.name).join(', ')}</div>
                {s.title && s.approvers.length > 0 && <div className={cx('text-xs', muted)}>{s.approvers.map((a) => a.name).join(', ')}</div>}
                {s.approvers.length > 1 && (
                  <div className={cx('text-xs italic', muted)}>{s.mode === 'any' ? locale.anyOne : locale.parallel}</div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>
    );
  };

  const stepsEdit = (rule: ApprovalRule, band: ApprovalBand, range: string) => (
    <ol {...slot('steps', 'flex flex-wrap items-center gap-1.5')}>
      {band.steps.map((s, i) => {
        const n = i + 1;
        return (
          <li key={s.key} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink/45 dark:text-ink-dark/45" />}
            <div {...slot('step', 'w-72 space-y-1.5 rounded-md border border-line bg-page p-2 dark:border-line-dark dark:bg-page-dark')}>
              <div className="flex items-center gap-1">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary-strong dark:bg-primary/25 dark:text-primary-light" aria-hidden="true">
                  {n}
                </span>
                <Input
                  size="small"
                  className="min-w-0 flex-1"
                  value={s.title}
                  placeholder={locale.titlePlaceholder}
                  aria-label={locale.stepTitle(n)}
                  disabled={disabled}
                  status={!s.title.trim() && !s.approvers.length ? 'error' : undefined}
                  onChange={(e) => setStep(rule.key, band.key, s.key, { title: e.target.value })}
                />
                <Button type="text" size="small" icon={<ChevronLeft />} aria-label={locale.stepEarlier(n)} title={locale.stepEarlier(n)} disabled={disabled || i === 0} onClick={() => setSteps(rule.key, band.key, (st) => move(st, i, i - 1))} />
                <Button
                  type="text"
                  size="small"
                  icon={<ChevronRight />}
                  aria-label={locale.stepLater(n)}
                  title={locale.stepLater(n)}
                  disabled={disabled || i === band.steps.length - 1}
                  onClick={() => setSteps(rule.key, band.key, (st) => move(st, i, i + 1))}
                />
                <Button type="text" danger size="small" icon={<X />} aria-label={locale.removeStep(n)} title={locale.removeStep(n)} disabled={disabled} onClick={() => setSteps(rule.key, band.key, (st) => st.filter((x) => x.key !== s.key))} />
              </div>
              <TagInput
                size="small"
                value={s.approvers.map((a) => a.name)}
                placeholder={locale.approverPlaceholder}
                aria-label={locale.stepApprovers(n)}
                disabled={disabled}
                onChange={(names: string[]) => setStep(rule.key, band.key, s.key, { approvers: names.map((name) => s.approvers.find((a) => a.name === name) ?? { name }) })}
              />
              {s.approvers.length > 1 && (
                <Checkbox className="text-xs" checked={s.mode === 'any'} disabled={disabled} onChange={(e) => setStep(rule.key, band.key, s.key, { mode: e.target.checked ? 'any' : 'all' })}>
                  {locale.anyOne}
                </Checkbox>
              )}
            </div>
          </li>
        );
      })}
      <li className="flex items-center gap-1.5">
        {band.steps.length > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-ink/45 dark:text-ink-dark/45" />}
        <Button
          type="dashed"
          size="small"
          icon={<Plus />}
          aria-label={locale.addStepFor(range)}
          disabled={disabled}
          onClick={() => setSteps(rule.key, band.key, (st) => [...st, { key: newKey('step'), title: '', approvers: [], mode: 'all' }])}
        >
          {locale.addStep}
        </Button>
      </li>
    </ol>
  );

  const rangeEdit = (rule: ApprovalRule, band: ApprovalBand, bandIssues: ApprovalMatrixIssue[]) => {
    const err = (field: 'from' | 'to') => (bandIssues.some((x) => x.field === field && x.level === 'error') ? 'error' : undefined);
    const curr = currency || null;
    return (
      <div className="grid gap-1.5">
        <label className={cx('min-w-0 text-xs', muted)}>
          {locale.from}
          <CurrencyInput size="small" className="mt-0.5" prefix={curr} precision={precision} value={band.from} status={err('from')} disabled={disabled} onChange={(v: number | null) => setBand(rule.key, band.key, (b) => ({ ...b, from: v }))} />
        </label>
        <label className={cx('min-w-0 text-xs', muted)}>
          {locale.to}
          <CurrencyInput
            size="small"
            className="mt-0.5"
            prefix={curr}
            precision={precision}
            value={band.to}
            placeholder={locale.noLimit}
            status={err('to')}
            disabled={disabled}
            onChange={(v: number | null) => setBand(rule.key, band.key, (b) => ({ ...b, to: v }))}
          />
        </label>
      </div>
    );
  };

  const issueList = (list: ApprovalMatrixIssue[]) =>
    list.length > 0 && (
      <ul {...slot('issues', 'mt-1.5 space-y-0.5 text-xs')}>
        {list.map((x, k) => (
          <li key={k} className={ISSUE_TEXT[x.level]}>
            {issueText(x)}
          </li>
        ))}
      </ul>
    );

  const ruleView = (rule: ApprovalRule) => {
    const ruleIssues = issues.filter((x) => x.ruleKey === rule.key);
    const activeRule = hit?.rule.key === rule.key;
    return (
      <section
        key={rule.key}
        aria-label={rule.label ?? undefined}
        {...slot('rule', cx('overflow-hidden rounded-lg border bg-surface text-ink dark:bg-surface-dark dark:text-ink-dark', activeRule ? 'border-primary/60' : 'border-line dark:border-line-dark'))}
      >
        <header {...slot('header', 'flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-page px-3 py-2 dark:border-line-dark dark:bg-page-dark')}>
          {rule.label && <span className="text-sm font-semibold">{rule.label}</span>}
          {conditions(rule)}
          {canEditRules && matrix.rules.length > 1 && (
            <Button type="text" danger size="small" icon={<Trash2 />} className="ml-auto" disabled={disabled} onClick={() => setRules((rules) => rules.filter((r) => r.key !== rule.key))}>
              {locale.removeRule}
            </Button>
          )}
        </header>
        {ruleIssues.some((x) => x.key === null) && <div className="px-3 pt-2">{issueList(ruleIssues.filter((x) => x.key === null))}</div>}
        <ol aria-label={locale.bands}>
          {rule.bands.map((band, i) => {
            const bandIssues = ruleIssues.filter((x) => x.key === band.key);
            const range = rangeText(band, i);
            const active = activeRule && hit?.band?.key === band.key;
            return (
              <li
                key={band.key}
                {...slot(
                  'band',
                  cx(
                    'grid gap-x-4 gap-y-2 border-b border-line px-3 py-3 last:border-b-0 md:grid-cols-[14rem_minmax(0,1fr)_auto] dark:border-line-dark',
                    active && 'bg-primary/[0.06] dark:bg-primary/15'
                  )
                )}
              >
                <div {...slot('range', 'min-w-0')}>
                  {editable ? (
                    rangeEdit(rule, band, bandIssues)
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium tabular-nums">
                      {range}
                      {active && <Tag color="processing">{locale.applies}</Tag>}
                    </div>
                  )}
                  {editable && active && (
                    <Tag color="processing" className="mt-1.5">
                      {locale.applies}
                    </Tag>
                  )}
                  {issueList(bandIssues.filter((x) => x.field !== 'steps'))}
                </div>
                <div className="min-w-0">
                  {editable ? stepsEdit(rule, band, range) : stepsView(band)}
                  {issueList(bandIssues.filter((x) => x.field === 'steps'))}
                </div>
                {editable && (
                  <div className="flex items-start gap-0.5 md:flex-col">
                    <Button type="text" size="small" icon={<ChevronUp />} aria-label={locale.moveUp(range)} title={locale.moveUp(range)} disabled={disabled || i === 0} onClick={() => setBands(rule.key, (bs) => move(bs, i, i - 1))} />
                    <Button
                      type="text"
                      size="small"
                      icon={<ChevronDown />}
                      aria-label={locale.moveDown(range)}
                      title={locale.moveDown(range)}
                      disabled={disabled || i === rule.bands.length - 1}
                      onClick={() => setBands(rule.key, (bs) => move(bs, i, i + 1))}
                    />
                    <Button type="text" danger size="small" icon={<Trash2 />} aria-label={locale.removeBand(range)} title={locale.removeBand(range)} disabled={disabled} onClick={() => setBands(rule.key, (bs) => bs.filter((b) => b.key !== band.key))} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {editable && (
          // full-width footer button, so the hover covers the whole bar
          <div {...slot('add-band', 'border-t border-line dark:border-line-dark')}>
            <Button type="text" block icon={<Plus />} className="h-9 rounded-none" disabled={disabled} onClick={() => setBands(rule.key, (bs) => appendBand(bs))}>
              {locale.addBand}
            </Button>
          </div>
        )}
      </section>
    );
  };

  return (
    <FormItemContext.Provider value={NO_ITEM}>
      <div role="group" aria-label={ariaLabel ?? locale.matrix} {...rest} {...slot('root', 'space-y-3')}>
        {matrix.rules.length ? matrix.rules.map(ruleView) : <p {...slot('empty', cx('text-sm', muted))}>{locale.empty}</p>}
        {canEditRules && (
          <Button
            className={slot.cls('add-rule')}
            style={slot.sty('add-rule')}
            type="dashed"
            block
            icon={<Plus />}
            disabled={disabled}
            onClick={() => setRules((rules) => [...rules, { key: newKey('rule'), match: {}, bands: [{ key: newKey('band'), from: 0, to: null, steps: [] }] }])}
          >
            {locale.addRule}
          </Button>
        )}
      </div>
    </FormItemContext.Provider>
  );
}
