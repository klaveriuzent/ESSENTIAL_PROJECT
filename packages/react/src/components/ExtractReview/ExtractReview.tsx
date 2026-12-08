import { useRef, useState } from 'react';
import { Check, Pencil, RotateCcw, WandSparkles, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useControlled } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { acceptAbove, boxStyle, confidenceLevel, countDecisions, decisionOf, parseEdited, pendingAbove, resultValues } from '@klaveriuzent/essential-ui-core/ExtractReview/extractReviewUtils.js';
import type { HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ExtractedField, FieldDecision, FieldDecisions, ReviewStatus } from '@klaveriuzent/essential-ui-core/ExtractReview/extractReviewUtils.js';

export type { FieldDecision, FieldDecisions, ReviewStatus };

/** Parts of an ExtractReview (classNames / styles keys; data-slot="extract-review-<part>"). */
export type ExtractReviewPart = 'root' | 'preview' | 'box' | 'panel' | 'header' | 'body' | 'field' | 'label' | 'value' | 'actions' | 'footer';

/** Confidence level of a field. */
export type ConfidenceLevel = 'high' | 'medium' | 'low';

/** One field your extraction returned. */
export interface ExtractReviewField extends ExtractedField {
  /** Unique key (the key in decisions and in the submitted values) */
  key: string;
  /** Field name */
  label: string;
  /** The value read from the document */
  value?: unknown;
  /** Confidence between 0 and 1 */
  confidence?: number | null;
  /** Source box in percent of the page (0–100) */
  bbox?: { x: number; y: number; w: number; h: number };
  /** Type for editing: number / money read 1,250,000 back as a number. @default 'text' */
  type?: 'text' | 'number' | 'money' | 'date';
  /** Formats the value for display */
  render?: (value: unknown) => ReactNode;
}

/** The document shown on the left. */
export interface ExtractReviewDocument {
  /** URL of the page image or PDF */
  src: string;
  /** image (boxes line up exactly) or pdf (in a frame). @default 'image' */
  type?: 'image' | 'pdf';
  /** Accessible name of the document */
  alt?: string;
}

/** What fieldRender gets besides the field. */
export interface ExtractReviewFieldInfo {
  /** The decision made so far ({ status: 'pending' } without one) */
  decision: FieldDecision;
  /** Confidence level */
  level: ConfidenceLevel;
  /** The value to show: the corrected one when edited, else the extracted one */
  value: unknown;
}

export interface ExtractReviewProps<T extends ExtractReviewField = ExtractReviewField>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'onSubmit' | 'defaultValue' | 'title' | 'className' | 'style' | 'children'>,
    PartProps<ExtractReviewPart> {
  /** A page image (boxes line up exactly) or a PDF in a frame */
  document?: ExtractReviewDocument;
  /** Your own preview instead of document; boxes are placed over it */
  preview?: ReactNode;
  /** What the app's OCR / AI service read: value, a 0–1 confidence, the source bbox in percent of the page, type for editing (number / money read 1,250,000), render for display. @default [] */
  fields?: T[];
  /** Decision per field ({ [key]: { status, value? } }) */
  value?: FieldDecisions;
  /** Decision per field at the start. @default {} */
  defaultValue?: FieldDecisions;
  /** Every decision, with all decisions */
  onChange?: (decisions: FieldDecisions) => void;
  /** Confidence for "accept all" and the high level. @default 0.85 */
  threshold?: number;
  /** Values of the accepted and edited fields */
  onSubmit?: (values: Record<string, unknown>, decisions: FieldDecisions) => void;
  /** Height of the document area. @default 520 */
  previewHeight?: number | string;
  /** Panel title. @default locale.title */
  title?: ReactNode;
  /** Texts: title, document, reviewed(done, total), acceptAbove(n, pct), accept, edit, reject, undo, save, cancel, submit(n), status, level, was, empty, noSource */
  locale?: ComponentLocaleProp<'ExtractReview'>;
  /** Own content of a field row (label, confidence, value); the Accept / Edit / Reject buttons and the edit box stay */
  fieldRender?: { f(field: T, info: ExtractReviewFieldInfo): ReactNode }['f'];
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Pencil, RotateCcw, WandSparkles, X };

const DEFAULT_LOCALE = {
  title: 'Extracted fields',
  document: 'Document',
  reviewed: (done, total) => `${done} of ${total} reviewed`,
  acceptAbove: (n, pct) => `Accept ${n} at ${pct}% or more`,
  accept: 'Accept',
  edit: 'Edit',
  reject: 'Reject',
  undo: 'Undo',
  save: 'Save',
  cancel: 'Cancel',
  submit: (n) => `Use ${n} ${n === 1 ? 'field' : 'fields'}`,
  status: { accepted: 'Accepted', edited: 'Edited', rejected: 'Rejected', pending: 'To review' },
  level: { high: 'high confidence', medium: 'medium confidence', low: 'low confidence' },
  was: 'was',
  empty: 'empty',
  noSource: 'No source marked',
} satisfies ComponentLocale<'ExtractReview'>;

// colors per confidence level for the source boxes and the badges
const LEVEL: Record<ConfidenceLevel, { box: string; dot: string; text: string }> = {
  high: { box: 'border-success bg-success/10', dot: 'bg-success', text: 'text-success dark:text-success-light' },
  medium: { box: 'border-warning bg-warning/15', dot: 'bg-warning', text: 'text-amber-700 dark:text-warning' },
  low: { box: 'border-danger bg-danger/10', dot: 'bg-danger', text: 'text-danger dark:text-danger-light' },
};

const STATUS_TAG: Record<Exclude<ReviewStatus, 'pending'>, string> = {
  accepted: 'bg-success/12 text-success-strong dark:text-success-light',
  edited: 'bg-primary/12 text-primary-strong dark:text-primary-light',
  rejected: 'bg-danger/10 text-danger-strong dark:text-danger-light',
};

const iconButton = (tone: 'accept' | 'reject' | 'neutral') =>
  cx(
    'flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none',
    tone === 'accept' && 'text-success hover:bg-success/12 dark:text-success-light',
    tone === 'reject' && 'text-danger hover:bg-danger/10 dark:text-danger-light',
    tone === 'neutral' && 'text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark'
  );

const show = (field: ExtractReviewField, value: unknown): ReactNode => {
  if (value === undefined || value === null || value === '') return null;
  return field.render ? field.render(value) : String(value);
};

/**
 * Review of fields filled automatically from a document (e.g. a vendor quotation read by an AI or
 * OCR service of your app): the document on the left with a box on each field's source, the fields
 * on the right with their confidence, to accept, correct or reject one by one, or all at once above
 * a threshold. Pointing at a field lights up its box, and the other way round.
 *
 * The component does not read documents itself; give it what your extraction returned.
 *
 * @param {{ src, type?: 'image' | 'pdf', alt? }} document   page image (boxes line up exactly) or a PDF in a frame
 * @param {React.ReactNode} preview   your own preview instead of `document`; boxes are placed over it
 * @param {{ key, label, value, confidence, bbox?: { x, y, w, h }, type?: 'text'|'number'|'money'|'date', render? }[]} fields
 *                                    bbox in percent of the page (0–100)
 * @param {object} value / defaultValue / onChange(decisions)   { [key]: { status, value? } }
 * @param {number} threshold          confidence for "accept all" and the high level (default 0.85)
 * @param {(values, decisions) => void} onSubmit   values of the accepted and corrected fields
 * @param {number|string} previewHeight   height of the document area (default 520)
 * @param {(field, info: { decision, level, value }) => ReactNode} fieldRender   own content of a field row (label,
 *                                    confidence and value); the Accept / Edit / Reject buttons and the edit box stay
 * @param {object} classNames / styles   class / style per part: root, preview, box, panel, header, body, field,
 *                                    label, value, actions, footer (parts carry data-slot="extract-review-<part>")
 * Defaults for every ExtractReview can come from <ConfigProvider components={{ ExtractReview: {...} }}>.
 */
export default function ExtractReview<T extends ExtractReviewField = ExtractReviewField>(props: ExtractReviewProps<T>) {
  const {
    document: doc,
    preview,
    fields = [],
    value: valueProp,
    defaultValue = {},
    onChange,
    threshold = 0.85,
    onSubmit,
    previewHeight = 520,
    title,
    fieldRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('ExtractReview', props);
  const slot = slots('extract-review', { className, style, classNames, styles });
  const { Check, Pencil, RotateCcw, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('ExtractReview', DEFAULT_LOCALE, localeProp);
  const [decisions, setDecisionsState] = useControlled(valueProp, defaultValue);
  const [hot, setHot] = useState<string | null>(null); // field key under the pointer or focus
  const [editing, setEditing] = useState<{ key: string; text: string } | null>(null); // { key, text }
  const rowRefs = useRef<Partial<Record<string, HTMLLIElement | null>>>({});
  const boxRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  const setDecisions = (next: FieldDecisions) => {
    setDecisionsState(next);
    onChange?.(next);
  };
  const decide = (key: string, decision: FieldDecision | null) => {
    const next = { ...decisions };
    if (decision) next[key] = decision;
    else delete next[key];
    setDecisions(next);
  };

  const counts = countDecisions(fields, decisions);
  const above = pendingAbove(fields, decisions, threshold);
  const values = resultValues(fields, decisions);
  const usable = Object.keys(values).length;
  const levels = { high: threshold, low: Math.min(0.6, threshold) };

  const saveEdit = () => {
    if (!editing) return;
    const field = fields.find((f) => f.key === editing.key);
    decide(editing.key, { status: 'edited', value: parseEdited(editing.text, field?.type) });
    setEditing(null);
  };

  const focusRow = (key: string) => {
    setHot(key);
    rowRefs.current[key]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const focusBox = (key: string) => {
    setHot(key);
    boxRefs.current[key]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const height = typeof previewHeight === 'number' ? `${previewHeight}px` : previewHeight;
  // part classes once per render, not per field
  const boxBase = slot.cls('box', 'absolute cursor-pointer rounded-[3px] border-2 transition-[background-color,box-shadow,opacity] focus-visible:outline-none');
  const boxUserStyle = styles?.box;
  const fieldBase = slot.cls('field', 'flex items-start gap-3 px-4 py-2.5 transition-colors');
  const fieldStyle = slot.sty('field');
  const labelProps = slot('label', 'flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65');
  const valueBase = slot.cls('value', 'mt-0.5 font-medium break-words');
  const valueStyle = slot.sty('value');
  const actionsProps = slot('actions', 'flex shrink-0 items-center gap-0.5 pt-1');

  return (
    <div {...rest} {...slot('root', 'grid gap-4 text-sm text-ink lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] dark:text-ink-dark')}>
      {/* document with the source boxes */}
      <div {...slot('preview', 'overflow-auto rounded-lg border border-line bg-page dark:border-line-dark dark:bg-page-dark', { maxHeight: height })}>
        <div className="relative">
          {preview ??
            (doc?.type === 'pdf' ? (
              <iframe src={doc.src} title={doc.alt ?? locale.document} className="block w-full border-0 bg-white" style={{ height }} />
            ) : (
              <img src={doc?.src} alt={doc?.alt ?? locale.document} className="block h-auto w-full bg-white select-none" draggable={false} />
            ))}
          {fields.map((f) => {
            const pos = boxStyle(f.bbox);
            if (!pos) return null;
            const level = confidenceLevel(f.confidence, levels);
            const status = decisionOf(decisions, f.key).status;
            const on = hot === f.key;
            return (
              <button
                key={f.key}
                type="button"
                ref={(el) => {
                  boxRefs.current[f.key] = el;
                }}
                aria-label={`${f.label}: ${show(f, f.value) ?? locale.empty}`}
                onPointerEnter={() => setHot(f.key)}
                onPointerLeave={() => setHot((h) => (h === f.key ? null : h))}
                onFocus={() => setHot(f.key)}
                onClick={() => focusRow(f.key)}
                data-slot="extract-review-box"
                className={cx(
                  boxBase,
                  // to review: dashed in the confidence color; accepted / edited: solid green; rejected: faint
                  status === 'rejected'
                    ? 'border-dashed border-ink/40 bg-transparent opacity-50 dark:border-ink-dark/40'
                    : status === 'pending'
                      ? cx('border-dashed', LEVEL[level].box)
                      : 'border-solid border-success bg-success/15',
                  on && 'z-10 opacity-100 ring-4 ring-primary/30'
                )}
                style={boxUserStyle ? { ...pos, ...boxUserStyle } : pos}
              >
                {on && (
                  <span className="pointer-events-none absolute bottom-full left-0 mb-1 rounded bg-neutral-800 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-white shadow dark:bg-neutral-600">
                    {f.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* fields to review */}
      <div {...slot('panel', 'flex min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark', { maxHeight: height })}>
        <div {...slot('header', 'border-b border-line px-4 py-3 dark:border-line-dark')}>
          <div className="flex items-center gap-2">
            <WandSparkles className="size-4 text-primary dark:text-primary-light" aria-hidden="true" />
            <h3 className="font-semibold">{title ?? locale.title}</h3>
            <span className="ml-auto text-xs text-ink/65 dark:text-ink-dark/65">{locale.reviewed(counts.reviewed, counts.total)}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${counts.total ? (counts.reviewed / counts.total) * 100 : 0}%` }} />
          </div>
          {above > 0 && (
            <Button size="small" className="mt-2.5" icon={<Check />} onClick={() => setDecisions(acceptAbove(fields, decisions, threshold))}>
              {locale.acceptAbove(above, Math.round(threshold * 100))}
            </Button>
          )}
        </div>

        <ul {...slot('body', 'min-h-0 flex-1 divide-y divide-line overflow-y-auto dark:divide-line-dark')}>
          {fields.map((f) => {
            const d = decisionOf(decisions, f.key);
            const level = confidenceLevel(f.confidence, levels);
            const on = hot === f.key;
            const isEditing = editing?.key === f.key;
            const shown = d.status === 'edited' ? show(f, d.value) : show(f, f.value);
            return (
              <li
                key={f.key}
                ref={(el) => {
                  rowRefs.current[f.key] = el;
                }}
                onPointerEnter={() => setHot(f.key)}
                onPointerLeave={() => setHot((h) => (h === f.key ? null : h))}
                onFocus={() => focusBox(f.key)}
                data-slot="extract-review-field"
                className={cx(fieldBase, on ? 'bg-primary/[0.06]' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]', d.status === 'rejected' && 'opacity-60')}
                style={fieldStyle}
              >
                <div className="min-w-0 flex-1">
                  {fieldRender && !isEditing ? (
                    fieldRender(f, { decision: d, level, value: d.status === 'edited' ? d.value : f.value })
                  ) : (
                    <>
                  <div {...labelProps}>
                    <span className="truncate">{f.label}</span>
                    <span className={cx('flex shrink-0 items-center gap-1 tabular-nums', LEVEL[level].text)} title={locale.level[level]}>
                      <span className={cx('size-1.5 rounded-full', LEVEL[level].dot)} aria-hidden="true" />
                      {Math.round((f.confidence ?? 0) * 100)}%<span className="sr-only"> {locale.level[level]}</span>
                    </span>
                    {!f.bbox && <span className="shrink-0 italic">· {locale.noSource}</span>}
                    {d.status !== 'pending' && <span className={cx('ml-auto shrink-0 rounded px-1.5 py-px text-[11px] font-medium', STATUS_TAG[d.status])}>{locale.status[d.status]}</span>}
                  </div>
                  {isEditing ? (
                    <form
                      className="mt-1 flex items-center gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveEdit();
                      }}
                    >
                      <input
                        autoFocus
                        value={editing.text}
                        onChange={(e) => setEditing({ key: f.key, text: e.target.value })}
                        onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
                        aria-label={f.label}
                        className="h-7 min-w-0 flex-1 rounded-md border border-primary bg-surface px-2 text-sm ring-2 ring-primary/20 outline-none dark:bg-surface-dark"
                      />
                      <Button size="small" type="primary" htmlType="submit">
                        {locale.save}
                      </Button>
                      <Button size="small" onClick={() => setEditing(null)}>
                        {locale.cancel}
                      </Button>
                    </form>
                  ) : (
                    <p data-slot="extract-review-value" className={cx(valueBase, d.status === 'rejected' && 'line-through')} style={valueStyle}>{shown ?? <span className="font-normal text-ink/65 italic dark:text-ink-dark/65">{locale.empty}</span>}</p>
                  )}
                  {d.status === 'edited' && !isEditing && (
                    <p className="text-xs text-ink/65 dark:text-ink-dark/65">
                      {locale.was}: <span className="line-through">{show(f, f.value) ?? locale.empty}</span>
                    </p>
                  )}
                    </>
                  )}
                </div>
                {!isEditing && (
                  <div {...actionsProps}>
                    {d.status === 'pending' ? (
                      <>
                        <button type="button" className={iconButton('accept')} aria-label={`${locale.accept}: ${f.label}`} title={locale.accept} onClick={() => decide(f.key, { status: 'accepted' })}>
                          <Check className="size-4" />
                        </button>
                        <button type="button" className={iconButton('neutral')} aria-label={`${locale.edit}: ${f.label}`} title={locale.edit} onClick={() => setEditing({ key: f.key, text: f.value == null ? '' : String(f.value) })}>
                          <Pencil className="size-3.5" />
                        </button>
                        <button type="button" className={iconButton('reject')} aria-label={`${locale.reject}: ${f.label}`} title={locale.reject} onClick={() => decide(f.key, { status: 'rejected' })}>
                          <X className="size-4" />
                        </button>
                      </>
                    ) : (
                      <button type="button" className={iconButton('neutral')} aria-label={`${locale.undo}: ${f.label}`} title={locale.undo} onClick={() => decide(f.key, null)}>
                        <RotateCcw className="size-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {onSubmit && (
          <div {...slot('footer', 'flex items-center justify-end gap-2 border-t border-line px-4 py-2.5 dark:border-line-dark')}>

            <Button type="primary" disabled={!usable} onClick={() => onSubmit(values, decisions)}>
              {locale.submit(usable)}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
