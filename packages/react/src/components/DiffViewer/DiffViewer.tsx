import { Fragment, useMemo, useState } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { countChanges, diffFields, diffRows, foldRows, wordDiff } from '@klaveriuzent/essential-ui-core/DiffViewer/diffUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';
import type { PartProps, Slot, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DiffField, DiffLine, DiffRow, WordPart } from '@klaveriuzent/essential-ui-core/DiffViewer/diffUtils.js';

export type { DiffLine, DiffRow, WordPart };

/** Parts of a DiffViewer (classNames / styles keys; data-slot="diff-viewer-<part>"). */
export type DiffViewerPart = 'root' | 'header' | 'table' | 'line' | 'line-number' | 'sign' | 'content' | 'added' | 'removed' | 'fold' | 'empty' | 'label' | 'footer';

/** A row of record mode. */
export interface DiffViewerField extends DiffField {
  /** Field name in both records */
  key: string;
  /** Row label; default the key */
  label?: ReactNode;
  /** Formats a value, e.g. as currency */
  render?: (value: unknown) => ReactNode;
  /** Compares the two values your own way; default JSON equality */
  isEqual?: (oldValue: unknown, newValue: unknown) => boolean;
}

export interface DiffViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<DiffViewerPart> {
  /** Old version. Text = compared line by line; object = compared field by field */
  oldValue?: string | Record<string, unknown>;
  /** New version. Text = compared line by line; object = compared field by field */
  newValue?: string | Record<string, unknown>;
  /** Record mode: the fields to compare, in order. render formats a value (e.g. currency), isEqual compares your own way. Without it every key is used */
  fields?: DiffViewerField[];
  /** Record mode: list only the changed fields. @default false */
  hideUnchanged?: boolean;
  /** Text mode: old and new side by side; false = one column. @default true */
  splitView?: boolean;
  /** Text mode: unchanged lines kept around each change; the rest fold away and can be opened. Infinity = show all. @default 3 */
  context?: number;
  /** Ignore whitespace differences. @default false */
  ignoreWhitespace?: boolean;
  /** Mark the changed words inside a line / field. @default true */
  wordDiff?: boolean;
  /** Line numbers. @default true */
  showLineNumbers?: boolean;
  /** Old column heading. @default 'Before' */
  oldTitle?: ReactNode;
  /** New column heading. @default 'After' */
  newTitle?: ReactNode;
  /** Texts: before, after, field, noChanges, unchanged(n), unchangedFields(n), added, removed, changed, tooLarge (note shown when the texts are too large to compare line by line) */
  locale?: ComponentLocaleProp<'DiffViewer'>;
  /** Table name for screen readers */
  'aria-label'?: string;
}

type DiffViewerTexts = ComponentLocale<'DiffViewer'>;
type Side = 'remove' | 'add' | 'equal';
/** The text of a line (or a field value) with its word marks. */
interface TextLine {
  text: ReactNode;
  parts?: Array<{ text: ReactNode; changed: boolean }>;
}
/** The root element's props, built by DiffViewer for both modes. */
type RootProps = HTMLAttributes<HTMLDivElement> & SlotProps;

const DEFAULT_LOCALE = {
  before: 'Before',
  after: 'After',
  field: 'Field',
  noChanges: 'No changes',
  unchanged: (n) => `${n} unchanged ${n === 1 ? 'line' : 'lines'}`,
  unchangedFields: (n) => `${n} unchanged ${n === 1 ? 'field' : 'fields'}`,
  added: 'added',
  removed: 'removed',
  changed: 'changed',
  tooLarge: 'Too large to compare line by line: every old line is shown as removed and every new line as added.',
} satisfies DiffViewerTexts;

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

// colors per side; the sign column keeps the meaning readable without color
const TONE: Record<Side, { row: string; gutter: string; mark: string; sign: string }> = {
  remove: { row: 'bg-danger/10', gutter: 'bg-danger/15 text-danger-strong dark:text-danger-light', mark: 'rounded-sm bg-danger/25 dark:bg-danger/40', sign: '−' },
  add: { row: 'bg-success/10', gutter: 'bg-success/15 text-success-strong dark:text-success-light', mark: 'rounded-sm bg-success/25 dark:bg-success/40', sign: '+' },
  equal: { row: '', gutter: 'text-ink/65 dark:text-ink-dark/65', mark: '', sign: '' },
};

/** Line text, with the changed words wrapped in <del> / <ins>. */
function Text({ line, side }: { line: TextLine | undefined; side: Side }) {
  if (!line) return null;
  if (!line.parts) return line.text === '' ? '​' : line.text;
  const Tag = side === 'remove' ? 'del' : 'ins';
  return line.parts.map((p, i) =>
    p.changed ? (
      <Tag key={i} className={cx('no-underline', TONE[side].mark)}>
        {p.text}
      </Tag>
    ) : (
      <Fragment key={i}>{p.text}</Fragment>
    )
  );
}

const numCell = 'w-[1%] min-w-10 px-2 text-right align-top whitespace-nowrap select-none tabular-nums';
const signCell = 'w-4 pl-1 align-top select-none';
const textCell = 'px-2 align-top whitespace-pre-wrap [overflow-wrap:anywhere]';

/**
 * Shows what changed between two versions: two texts line by line (with the changed words
 * marked), or two records field by field (e.g. a purchase order and its revision).
 *
 * @param {string|object} oldValue
 * @param {string|object} newValue
 * @param {{ key, label?, render?, isEqual? }[]} fields   record mode: rows to compare, in order
 * @param {boolean} splitView       text mode: old and new side by side (default) or in one column
 * @param {number} context          unchanged lines kept around each change (default 3; Infinity = all)
 * @param {boolean} hideUnchanged   record mode: list only the changed fields
 * @param {boolean} ignoreWhitespace
 * @param {boolean} showLineNumbers
 * @param {React.ReactNode} oldTitle / newTitle   column headings
 * @param {object} locale
 * @param {object} classNames / styles   class / style per part: root, header, table, line, line-number, sign,
 *        content, added, removed, fold, empty, label, footer (data-slot="diff-viewer-<part>"). The text cell of a
 *        line is "content", or "added" / "removed" when it changed (it then takes classNames.content too);
 *        in record mode a row is a "line", its name a "label" and its values "content" / "removed" / "added".
 * Defaults for every DiffViewer can come from <ConfigProvider components={{ DiffViewer: {...} }}>.
 */
export default function DiffViewer(props: DiffViewerProps) {
  const {
    oldValue,
    newValue,
    fields,
    splitView = true,
    context = 3,
    hideUnchanged = false,
    ignoreWhitespace = false,
    showLineNumbers = true,
    wordDiff: words = true,
    oldTitle,
    newTitle,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    ...rest // id, data-* reach the root element
  } = useComponentProps('DiffViewer', props);
  const locale = useComponentLocale('DiffViewer', DEFAULT_LOCALE, localeProp);
  const recordMode = isRecord(oldValue) || isRecord(newValue) || !!fields;
  const slot = slots('diff-viewer', { className, style, classNames, styles });
  const root: RootProps = { ...rest, ...slot('root', 'overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark') };

  return recordMode ? (
    <FieldDiff {...{ oldValue, newValue, fields, hideUnchanged, oldTitle, newTitle, locale, root, slot, ariaLabel, words }} />
  ) : (
    <TextDiff {...{ oldValue, newValue, splitView, context, ignoreWhitespace, showLineNumbers, words, oldTitle, newTitle, locale, root, slot, ariaLabel }} />
  );
}

/**
 * Props of a line's text cell: "content" for an unchanged line, "added" / "removed" for a changed one (with the
 * content classes under them). Cached per look, so a long diff merges classes only a few times.
 */
function textCellProps(slot: Slot<DiffViewerPart>) {
  const cache = new Map<string, SlotProps>();
  return (kind: 'content' | 'added' | 'removed', base: string): SlotProps => {
    const key = `${kind}|${base}`;
    let hit = cache.get(key);
    if (!hit) {
      const content = slot.cls('content', base);
      const s = slot.sty('content');
      hit =
        kind === 'content'
          ? { 'data-slot': 'diff-viewer-content', className: content, style: s }
          : { 'data-slot': `diff-viewer-${kind}`, className: slot.cls(kind, content), style: slot.sty(kind, s) };
      cache.set(key, hit);
    }
    return hit;
  };
}

/** "+3 −2" summary, colored and spelled out for screen readers. */
function Summary({ added, removed, locale }: { added: number; removed: number; locale: DiffViewerTexts }) {
  return (
    <span className="ml-auto flex shrink-0 items-center gap-2 font-mono text-xs tabular-nums">
      <span className="text-success-strong dark:text-success-light" title={`${added} ${locale.added}`}>
        +{added}
        <span className="sr-only"> {locale.added}</span>
      </span>
      <span className="text-danger-strong dark:text-danger-light" title={`${removed} ${locale.removed}`}>
        −{removed}
        <span className="sr-only"> {locale.removed}</span>
      </span>
    </span>
  );
}

const headerBase = 'border-b border-line bg-page py-2 text-sm font-medium dark:border-line-dark dark:bg-page-dark';

interface TextDiffProps {
  oldValue: DiffViewerProps['oldValue'];
  newValue: DiffViewerProps['newValue'];
  splitView: boolean;
  context: number;
  ignoreWhitespace: boolean;
  showLineNumbers: boolean;
  words: boolean;
  oldTitle: ReactNode;
  newTitle: ReactNode;
  locale: DiffViewerTexts;
  root: RootProps;
  slot: Slot<DiffViewerPart>;
  ariaLabel: string | undefined;
}

function TextDiff({ oldValue, newValue, splitView, context, ignoreWhitespace, showLineNumbers, words, oldTitle, newTitle, locale, root, slot, ariaLabel }: TextDiffProps) {
  const rows = useMemo(() => diffRows(oldValue, newValue, { ignoreWhitespace, words }), [oldValue, newValue, ignoreWhitespace, words]);
  const parts = useMemo(() => foldRows(rows, context), [rows, context]);
  const { added, removed } = countChanges(rows);
  const [opened, setOpened] = useState(() => new Set<number>()); // fold starts the user expanded
  const foldProps = slot(
    'fold',
    'flex w-full cursor-pointer items-center justify-center gap-2 border-y border-line bg-primary/[0.06] py-1 font-sans text-xs text-primary-strong transition-colors hover:bg-primary/[0.12] focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none focus-visible:ring-inset dark:border-line-dark dark:text-primary-light'
  );
  const cols = splitView ? (showLineNumbers ? 6 : 4) : showLineNumbers ? 4 : 2;
  // part props once per render (or once per look), not per line
  const KIND = { add: 'added', remove: 'removed', equal: 'content' } as const;
  const textProps = textCellProps(slot);
  const numUser = slot.cls('line-number', '');
  const numStyle = slot.sty('line-number');
  const signUser = slot.cls('sign', '');
  const signStyle = slot.sty('sign');
  const lineProps = slot('line');
  const numProps = (cls: string): SlotProps => ({ 'data-slot': 'diff-viewer-line-number', className: numUser ? tw(cls, numUser) : cls, style: numStyle });
  const signProps = (cls: string): SlotProps => ({ 'data-slot': 'diff-viewer-sign', className: signUser ? tw(cls, signUser) : cls, style: signStyle });

  const sideCells = (line: DiffLine | undefined, type: Side, keyPrefix: 'o' | 'n') => {
    const tone = TONE[line ? type : 'equal'];
    const empty = !line;
    return [
      showLineNumbers && (
        <td key={`${keyPrefix}n`} {...numProps(cx(numCell, empty ? 'bg-page dark:bg-page-dark' : tone.gutter))}>
          {line?.num}
        </td>
      ),
      <td key={`${keyPrefix}s`} {...signProps(cx(signCell, empty ? 'bg-page dark:bg-page-dark' : cx(tone.row, type === 'remove' ? 'text-danger' : 'text-success')))} aria-hidden="true">
        {line && tone.sign}
      </td>,
      <td key={`${keyPrefix}t`} {...textProps(empty ? 'content' : KIND[type], cx(textCell, empty ? 'bg-page dark:bg-page-dark' : tone.row, splitView && keyPrefix === 'o' && 'border-r border-line dark:border-line-dark'))}>
        <Text line={line} side={type} />
      </td>,
    ];
  };

  const splitRow = (r: DiffRow, i: string) => {
    const oldType = r.type === 'equal' ? 'equal' : 'remove';
    const newType = r.type === 'equal' ? 'equal' : 'add';
    return (
      <tr key={i} {...lineProps}>
        {sideCells(r.old, r.old ? oldType : 'equal', 'o')}
        {sideCells(r.new, r.new ? newType : 'equal', 'n')}
      </tr>
    );
  };

  // one column: each change block shows its removed lines, then its added lines
  const unifiedRows = (list: DiffRow[]) => {
    const out: ReactNode[] = [];
    let block: DiffRow[] = [];
    const line = (type: Side, l: DiffRow, key: string) => {
      const tone = TONE[type];
      out.push(
        <tr key={key} {...lineProps}>
          {showLineNumbers && <td {...numProps(cx(numCell, tone.gutter))}>{type !== 'add' ? l.old?.num : ''}</td>}
          {showLineNumbers && <td {...numProps(cx(numCell, tone.gutter))}>{type !== 'remove' ? l.new?.num : ''}</td>}
          <td {...signProps(cx(signCell, tone.row, type === 'remove' ? 'text-danger' : 'text-success'))} aria-hidden="true">
            {tone.sign}
          </td>
          <td {...textProps(KIND[type], cx(textCell, tone.row))}>
            <Text line={type === 'remove' ? l.old : type === 'add' ? l.new : l.old} side={type} />
          </td>
        </tr>
      );
    };
    const flush = () => {
      block.filter((r) => r.old).forEach((r) => line('remove', r, `r${r.old?.num}`));
      block.filter((r) => r.new).forEach((r) => line('add', r, `a${r.new?.num}`));
      block = [];
    };
    for (const r of list) {
      if (r.type === 'equal') {
        flush();
        line('equal', r, `e${r.old?.num}`);
      } else block.push(r);
    }
    flush();
    return out;
  };

  return (
    <div {...root}>
      {(oldTitle || newTitle || rows.length > 0) && (
        <div {...slot('header', cx(headerBase, splitView ? 'grid grid-cols-2' : 'flex items-center gap-3 px-3'))}>
          {splitView ? (
            <>
              <span className="truncate border-r border-line px-3 dark:border-line-dark">{oldTitle ?? locale.before}</span>
              <span className="flex min-w-0 items-center gap-3 px-3">
                <span className="truncate">{newTitle ?? locale.after}</span>
                <Summary added={added} removed={removed} locale={locale} />
              </span>
            </>
          ) : (
            <>
              <span className="truncate">
                {oldTitle ?? locale.before} → {newTitle ?? locale.after}
              </span>
              <Summary added={added} removed={removed} locale={locale} />
            </>
          )}
        </div>
      )}
      {rows.tooLarge && <p className="border-b border-line px-3 py-1.5 font-sans text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">{locale.tooLarge}</p>}
      <div className="overflow-x-auto">
        <table {...slot('table', 'w-full table-fixed border-collapse font-mono text-[13px] leading-5')} aria-label={ariaLabel}>
          {splitView && (
            <colgroup>
              {showLineNumbers && <col className="w-12" />}
              <col className="w-5" />
              <col />
              {showLineNumbers && <col className="w-12" />}
              <col className="w-5" />
              <col />
            </colgroup>
          )}
          {!splitView && (
            <colgroup>
              {showLineNumbers && <col className="w-12" />}
              {showLineNumbers && <col className="w-12" />}
              <col className="w-5" />
              <col />
            </colgroup>
          )}
          <tbody>
            {added === 0 && removed === 0 ? (
              <tr>
                <td colSpan={cols} {...slot('empty', 'px-3 py-6 text-center font-sans text-sm text-ink/65 dark:text-ink-dark/65')}>
                  {locale.noChanges}
                </td>
              </tr>
            ) : (
              parts.map((p, pi) => {
                if (p.fold && !opened.has(p.start)) {
                  return (
                    <tr key={`f${p.start}`}>
                      <td colSpan={cols} className="p-0">
                        <button
                          type="button"
                          onClick={() => setOpened((s) => new Set(s).add(p.start))}
                          {...foldProps}
                        >
                          <span aria-hidden="true">↕</span>
                          {locale.unchanged(p.rows.length)}
                        </button>
                      </td>
                    </tr>
                  );
                }
                return <Fragment key={pi}>{splitView ? p.rows.map((r, i) => splitRow(r, `${pi}-${i}`)) : unifiedRows(p.rows)}</Fragment>;
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const show = (v: unknown, render?: (value: unknown) => ReactNode): ReactNode => {
  if (v === undefined || v === null || v === '') return null;
  if (render) return render(v);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

/** "+2" / "−1.500": how much a number went up or down, in the field's own format. */
function Delta({ from, to, render }: { from: unknown; to: unknown; render?: (value: unknown) => ReactNode }) {
  if (typeof from !== 'number' || typeof to !== 'number' || from === to) return null;
  const d = to - from;
  return (
    <span className="ml-2 rounded bg-black/[0.05] px-1.5 py-px text-xs whitespace-nowrap text-ink/65 tabular-nums dark:bg-white/10 dark:text-ink-dark/75">
      {d > 0 ? '+' : '−'}
      {show(Math.abs(d), render)}
    </span>
  );
}

interface FieldDiffProps {
  oldValue: DiffViewerProps['oldValue'];
  newValue: DiffViewerProps['newValue'];
  fields: DiffViewerField[] | undefined;
  hideUnchanged: boolean;
  oldTitle: ReactNode;
  newTitle: ReactNode;
  locale: DiffViewerTexts;
  root: RootProps;
  slot: Slot<DiffViewerPart>;
  ariaLabel: string | undefined;
  words: boolean;
}

function FieldDiff({ oldValue, newValue, fields, hideUnchanged, oldTitle, newTitle, locale, root, slot, ariaLabel, words }: FieldDiffProps) {
  // a text on one side (with a record or fields on the other) is read like a record, as diffFields always did
  const all = useMemo(
    () => diffFields(oldValue as Record<string, unknown> | undefined, newValue as Record<string, unknown> | undefined, fields),
    [oldValue, newValue, fields]
  );
  const changed = all.filter((f) => f.changed);
  const list = hideUnchanged ? changed : all;
  const hidden = all.length - list.length;
  const empty = <span className="text-ink/65 dark:text-ink-dark/65">—</span>;
  // part props once per render, not per row
  const textProps = textCellProps(slot);
  const valueCell = 'px-3 py-2 align-top break-words';
  const rowProps = slot('line', 'border-b border-line last:border-b-0 dark:border-line-dark');
  const labelBase = 'px-3 py-2 text-left align-top font-normal whitespace-nowrap';
  const labelOn = slot('label', cx(labelBase, 'font-medium'));
  const labelOff = slot('label', cx(labelBase, 'text-ink/65 dark:text-ink-dark/65'));


  const cell = (f: (typeof all)[number], side: 'old' | 'new') => {
    const v = side === 'old' ? f.old : f.new;
    const shown = show(v, f.render);
    if (!f.changed) return shown ?? empty;
    if (shown === null) return empty;
    // plain text on both sides: mark only the changed words
    const a = show(f.old, f.render);
    const b = show(f.new, f.render);
    // numbers change as a whole ("Rp 12.450.000" -> "Rp 12.200.000"), so only text gets word marks
    const numeric = typeof f.old === 'number' || typeof f.new === 'number';
    if (words && !numeric && typeof a === 'string' && typeof b === 'string') {
      const parts = wordDiff(a, b)[side];
      return <Text line={{ text: shown, parts }} side={side === 'old' ? 'remove' : 'add'} />;
    }
    return <Text line={{ text: shown, parts: [{ text: shown, changed: true }] }} side={side === 'old' ? 'remove' : 'add'} />;
  };

  return (
    <div {...root}>
      <div className="overflow-x-auto">
        <table {...slot('table', 'w-full border-collapse text-sm')} aria-label={ariaLabel}>
          <thead>
            <tr {...slot('header', 'border-b border-line bg-page text-left font-medium dark:border-line-dark dark:bg-page-dark')}>
              <th className="w-[1%] px-3 py-2 font-medium whitespace-nowrap">{locale.field}</th>
              <th className="px-3 py-2 font-medium">{oldTitle ?? locale.before}</th>
              <th className="px-3 py-2 font-medium">
                <span className="flex items-center gap-3">
                  {newTitle ?? locale.after}
                  <span className="ml-auto text-xs font-normal text-ink/65 dark:text-ink-dark/65">
                    {changed.length} {locale.changed}
                  </span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 && (
              <tr>
                <td colSpan={3} {...slot('empty', 'px-3 py-6 text-center text-ink/65 dark:text-ink-dark/65')}>
                  {locale.noChanges}
                </td>
              </tr>
            )}
            {list.map((f) => (
              <tr key={f.key} {...rowProps}>
                <th scope="row" {...(f.changed ? labelOn : labelOff)}>
                  <span className="flex items-center gap-2">
                    <span className={cx('size-1.5 shrink-0 rounded-full', f.changed ? 'bg-warning' : 'bg-transparent')} aria-hidden="true" />
                    {f.label}
                    {f.changed && <span className="sr-only"> ({locale.changed})</span>}
                  </span>
                </th>
                <td {...(f.changed && f.old != null && f.old !== '' ? textProps('removed', cx(valueCell, 'bg-danger/[0.07]')) : textProps('content', valueCell))}>{cell(f, 'old')}</td>
                <td {...(f.changed && f.new != null && f.new !== '' ? textProps('added', cx(valueCell, 'bg-success/[0.07]')) : textProps('content', valueCell))}>
                  {cell(f, 'new')}
                  {f.changed && <Delta from={f.old} to={f.new} render={f.render} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidden > 0 && <div {...slot('footer', 'border-t border-line px-3 py-1.5 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>{locale.unchangedFields(hidden)}</div>}
    </div>
  );
}
