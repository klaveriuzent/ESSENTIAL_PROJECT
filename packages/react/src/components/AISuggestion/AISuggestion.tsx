import { useEffect, useRef, useState } from 'react';
import { Check, Info, WandSparkles, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Popover from '../Popover/Popover.tsx';
import { acceptsOnTab, percent, remaining } from '@klaveriuzent/essential-ui-core/AISuggestion/aiSuggestionUtils.js';
import type { HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';

/** Parts of an AISuggestion (classNames / styles keys; data-slot="ai-suggestion-<part>"). */
export type AISuggestionPart = 'root' | 'icon' | 'label' | 'title' | 'value' | 'confidence' | 'reason' | 'actions' | 'accept' | 'why' | 'dismiss' | 'hint';

/** Parts of an AISuggestion.Group (classNames / styles keys; data-slot="ai-suggestion-group-<part>"). */
export type AISuggestionGroupPart =
  | 'root'
  | 'header'
  | 'icon'
  | 'title'
  | 'toolbar'
  | 'list'
  | 'item'
  | 'item-title'
  | 'value'
  | 'confidence'
  | 'actions'
  | 'accept'
  | 'why'
  | 'dismiss'
  | 'empty';

export interface AISuggestionProps<V = unknown>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>,
    PartProps<AISuggestionPart> {
  /** The suggested value (passed to onAccept) */
  value?: V;
  /** How to show the suggested value. @default the value as text */
  label?: ReactNode;
  /** The current value: shown as a correction "old → new" */
  current?: unknown;
  /** Why, shown in the Why? popover */
  reason?: ReactNode;
  /** Where it comes from, shown in the Why? popover, e.g. "12 similar POs" */
  source?: ReactNode;
  /** Confidence 0–1, shown in the Why? popover */
  confidence?: number;
  /** When accepted; the suggestion then hides */
  onAccept?: { f(value: V | undefined): void }['f'];
  /** When dismissed; the suggestion then hides */
  onDismiss?: () => void;
  /** inline: a slim line under a field; callout: a box with a title. @default 'inline' */
  variant?: 'inline' | 'callout';
  /** Callout heading. @default locale.suggestion */
  title?: ReactNode;
  /** Input id: Tab accepts while the input is empty or holds its start, Escape dismisses */
  for?: string;
  /** Controlled visibility */
  open?: boolean;
  /** Texts: suggestion, accept, dismiss, why, whyTitle, confidence, source, tabHint, suggestions(n), acceptAll, dismissAll, allDone */
  locale?: ComponentLocaleProp<'AISuggestion'>;
}

/** One suggestion of an AISuggestion.Group. */
export interface AISuggestionItem {
  /** Unique key */
  key: string | number;
  /** The field or row it is for */
  title?: ReactNode;
  /** The suggested value */
  value?: unknown;
  /** How to show the value. @default the value as text */
  label?: ReactNode;
  /** The current value: shown as a correction "old → new" */
  current?: unknown;
  /** Why, shown in the Why? popover */
  reason?: ReactNode;
  /** Where it comes from */
  source?: ReactNode;
  /** Confidence 0–1 */
  confidence?: number;
}

export interface AISuggestionGroupProps<T extends AISuggestionItem = AISuggestionItem>
  extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'className' | 'style' | 'children'>,
    PartProps<AISuggestionGroupPart> {
  /** Suggestions per field or row. @default [] */
  items?: T[];
  /** When an item is accepted */
  onAccept?: { f(item: T): void }['f'];
  /** When an item is dismissed */
  onDismiss?: { f(item: T): void }['f'];
  /** Accept all at once; without it onAccept runs per item */
  onAcceptAll?: { f(items: T[]): void }['f'];
  /** Box title. @default 'n suggestions' */
  title?: ReactNode;
  /** Draw one row's content yourself; origin is the built-in content, accept() / dismiss() decide that item */
  itemRender?: { f(item: T, info: { origin: ReactNode; accept: () => void; dismiss: () => void }): ReactNode }['f'];
  /** Texts (same keys as AISuggestion) */
  locale?: ComponentLocaleProp<'AISuggestion'>;
}

type AISuggestionTexts = ComponentLocale<'AISuggestion'>;

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Info, WandSparkles, X };

const DEFAULT_LOCALE = {
  suggestion: 'Suggestion',
  accept: 'Accept',
  dismiss: 'Dismiss',
  why: 'Why?',
  whyTitle: 'Why this suggestion',
  confidence: 'Confidence',
  source: 'Based on',
  tabHint: 'Tab to accept',
  suggestions: (n) => `${n} ${n === 1 ? 'suggestion' : 'suggestions'}`,
  acceptAll: 'Accept all',
  dismissAll: 'Dismiss all',
  allDone: 'All suggestions handled.',
} satisfies AISuggestionTexts;

const show = (v: unknown): string => (v == null ? '' : String(v));

/** Reason, source and confidence in the "Why?" popover. */
function WhyContent({ reason, source, confidence, locale }: { reason?: ReactNode; source?: ReactNode; confidence?: number; locale: AISuggestionTexts }) {
  return (
    <div className="space-y-2 text-sm">
      {reason && <p>{reason}</p>}
      {(source || confidence != null) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-ink/65 dark:text-ink-dark/65">
          {confidence != null && (
            <>
              <dt>{locale.confidence}</dt>
              <dd className="font-medium text-ink/80 tabular-nums dark:text-ink-dark/80">{percent(confidence)}</dd>
            </>
          )}
          {source && (
            <>
              <dt>{locale.source}</dt>
              <dd className="text-ink/80 dark:text-ink-dark/80">{source}</dd>
            </>
          )}
        </dl>
      )}
    </div>
  );
}

const chipButton =
  'inline-flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none';

/** The suggested value, or "current → suggested" for a correction. */
function Value({ current, label }: { current: unknown; label: ReactNode }) {
  if (current == null || current === '') return <span className="font-medium text-ink dark:text-ink-dark">{label}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <del className="text-ink/65 decoration-danger/60 dark:text-ink-dark/65">{show(current)}</del>
      <span aria-hidden="true" className="text-ink/65 dark:text-ink-dark/65">
        →
      </span>
      <ins className="font-medium text-ink no-underline dark:text-ink-dark">{label}</ins>
    </span>
  );
}

/**
 * A value suggested by an AI or rules service of your app, next to the field or row it is for:
 * accept it, dismiss it, or read why. The component only shows what you give it.
 *
 * With `for` (the id of an input), Tab in that input accepts the suggestion while the input is empty
 * or holds the start of it, and Escape dismisses it; the hint "Tab to accept" shows while focused.
 *
 * @param {*} value                 the suggested value, passed to onAccept
 * @param {React.ReactNode} label   how to show it (default: the value as text)
 * @param {*} current               the field's current value: shows a correction "current → suggested"
 * @param {React.ReactNode} reason  why, shown in the "Why?" popover
 * @param {React.ReactNode} source  where it comes from, e.g. "12 similar POs"
 * @param {number} confidence       0–1
 * @param {(value) => void} onAccept
 * @param {() => void} onDismiss
 * @param {'inline'|'callout'} variant   inline: a slim line under a field; callout: a box with a title
 * @param {React.ReactNode} title   callout heading
 * @param {string} for              id of the input to bind Tab / Escape to
 * @param {boolean} open            controlled visibility (default: hides itself after accept / dismiss)
 * @param {object} classNames / styles   class / style per part: root, icon, label, title, value, confidence, reason,
 *                                       actions, accept, why, dismiss, hint (data-slot="ai-suggestion-<part>")
 * Defaults for every AISuggestion can come from <ConfigProvider components={{ AISuggestion: {...} }}>.
 */
export default function AISuggestion<V = unknown>(props: AISuggestionProps<V>) {
  const {
    value,
    label,
    current,
    reason,
    source,
    confidence,
    onAccept,
    onDismiss,
    variant = 'inline',
    title,
    for: forId,
    open: openProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('AISuggestion', props);
  const slot = slots('ai-suggestion', { className, style, classNames, styles });
  const { Check, Info, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('AISuggestion', DEFAULT_LOCALE, localeProp);
  const [closed, setClosed] = useState(false);
  const [fieldFocused, setFieldFocused] = useState(false);
  const open = openProp ?? !closed;
  const handlers = useRef<{ accept: () => void; dismiss: () => void; value: V | undefined; open: boolean } | null>(null);

  const accept = () => {
    setClosed(true);
    onAccept?.(value);
  };
  const dismiss = () => {
    setClosed(true);
    onDismiss?.();
  };
  handlers.current = { accept, dismiss, value, open };

  // Tab / Escape in the bound input
  useEffect(() => {
    if (!forId) return undefined;
    const el = document.getElementById(forId);
    if (!el) return undefined;
    const onKey = (e: KeyboardEvent) => {
      const h = handlers.current;
      if (!h?.open) return;
      if (acceptsOnTab(e, 'value' in el ? el.value : undefined, h.value)) {
        e.preventDefault();
        h.accept();
      } else if (e.key === 'Escape') h.dismiss();
    };
    const onFocus = () => setFieldFocused(true);
    const onBlur = () => setFieldFocused(false);
    el.addEventListener('keydown', onKey);
    el.addEventListener('focus', onFocus);
    el.addEventListener('blur', onBlur);
    if (document.activeElement === el) setFieldFocused(true);
    return () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('focus', onFocus);
      el.removeEventListener('blur', onBlur);
    };
  }, [forId]);

  if (!open) return null;
  const shown = label ?? show(value);
  const hasWhy = reason || source || confidence != null;

  const actions = (
    <span {...slot('actions', 'inline-flex items-center gap-0.5')}>
      <button type="button" onClick={accept} {...slot('accept', cx(chipButton, 'text-primary-strong hover:bg-primary/10 dark:text-primary-light'))}>
        <Check className="size-3.5" />
        {locale.accept}
      </button>
      {hasWhy && (
        <Popover trigger="click" placement="bottomLeft" title={locale.whyTitle} content={<WhyContent reason={reason} source={source} confidence={confidence} locale={locale} />}>
          <button type="button" {...slot('why', cx(chipButton, 'text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark'))}>
            <Info className="size-3.5" />
            {locale.why}
          </button>
        </Popover>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label={locale.dismiss}
        title={locale.dismiss}
        {...slot('dismiss', cx(chipButton, 'px-1 text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark'))}
      >
        <X className="size-3.5" />
      </button>
    </span>
  );

  if (variant === 'callout') {
    return (
      <div role="status" {...rest} {...slot('root', 'flex items-start gap-3 rounded-lg border border-primary/25 bg-primary/[0.05] px-3 py-2.5 text-sm dark:border-primary/30 dark:bg-primary/10')}>
        <span {...slot('icon', 'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary-strong dark:text-primary-light')}>
          <WandSparkles className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p {...slot('title', 'text-xs font-medium text-primary-strong dark:text-primary-light')}>
            {title ?? locale.suggestion}
            {confidence != null && <span {...slot('confidence', 'ml-1.5 font-normal text-ink/65 tabular-nums dark:text-ink-dark/65')}>{percent(confidence)}</span>}
          </p>
          <p {...slot('value', 'mt-0.5')}>
            <Value current={current} label={shown} />
          </p>
          {reason && <p {...slot('reason', 'mt-1 text-xs text-ink/65 dark:text-ink-dark/65')}>{reason}</p>}
          <div className="mt-1.5 -ml-1.5">{actions}</div>
        </div>
      </div>
    );
  }

  return (
    <div role="status" {...rest} {...slot('root', 'mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink/65 dark:text-ink-dark/65')}>
      <WandSparkles aria-hidden="true" className={slot.cls('icon', 'size-3.5 shrink-0 text-primary dark:text-primary-light')} style={slot.sty('icon')} data-slot="ai-suggestion-icon" />
      <span {...slot('label')}>{locale.suggestion}:</span>
      <span {...slot('value')}>
        <Value current={current} label={shown} />
      </span>
      {confidence != null && <span {...slot('confidence', 'text-ink/65 tabular-nums dark:text-ink-dark/65')}>{percent(confidence)}</span>}
      {actions}
      {forId && fieldFocused && <kbd {...slot('hint', 'rounded border border-line px-1 font-sans text-[10px] text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>{locale.tabHint}</kbd>}
    </div>
  );
}

/**
 * Several suggestions together, e.g. for the rows of a PR or the fields of a form, with accept all.
 *
 * @param {{ key, title, value, label?, current?, reason?, source?, confidence? }[]} items
 * @param {(item) => void} onAccept / onDismiss
 * @param {(items) => void} onAcceptAll     defaults to calling onAccept for each
 * @param {React.ReactNode} title
 * @param {(item, { origin, accept, dismiss }) => React.ReactNode} itemRender   draw a row's content yourself;
 *                                          origin is the built-in content, accept() / dismiss() decide the item
 * @param {object} classNames / styles   class / style per part: root, header, icon, title, toolbar, list, item,
 *                                       item-title, value, confidence, actions, accept, why, dismiss, empty
 *                                       (data-slot="ai-suggestion-group-<part>")
 * Defaults can come from <ConfigProvider components={{ 'AISuggestion.Group': {...} }}>.
 */
function Group<T extends AISuggestionItem = AISuggestionItem>(props: AISuggestionGroupProps<T>) {
  const {
    items = [],
    onAccept,
    onDismiss,
    onAcceptAll,
    title,
    itemRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('AISuggestion.Group', props);
  const slot = slots('ai-suggestion-group', { className, style, classNames, styles });
  const { Check, Info, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('AISuggestion', DEFAULT_LOCALE, localeProp);
  const [decided, setDecided] = useState<Record<string | number, 'accepted' | 'dismissed'>>({});
  const left = remaining(items, decided);
  const mark = (item: T, how: 'accepted' | 'dismissed') => setDecided((d) => ({ ...d, [item.key]: how }));

  // part classes once per render, not per row
  const cls = {
    item: slot('item', 'flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'),
    itemTitle: slot('item-title', 'w-full min-w-0 text-xs text-ink/65 sm:w-40 sm:shrink-0 dark:text-ink-dark/65'),
    value: slot('value', 'min-w-0 flex-1'),
    confidence: slot('confidence', 'ml-2 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65'),
    actions: slot('actions', 'inline-flex items-center gap-0.5'),
    accept: slot('accept', cx(chipButton, 'text-primary-strong hover:bg-primary/10 dark:text-primary-light')),
    why: slot('why', cx(chipButton, 'px-1 text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark')),
    dismiss: slot('dismiss', cx(chipButton, 'px-1 text-ink/75 hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark')),
  };

  const rowContent = (item: T) => {
    const accept = () => {
      mark(item, 'accepted');
      onAccept?.(item);
    };
    const dismiss = () => {
      mark(item, 'dismissed');
      onDismiss?.(item);
    };
    const origin = (
      <>
        <span {...cls.itemTitle}>{item.title}</span>
        <span {...cls.value}>
          <Value current={item.current} label={item.label ?? show(item.value)} />
          {item.confidence != null && <span {...cls.confidence}>{percent(item.confidence)}</span>}
        </span>
        <span {...cls.actions}>
          <button type="button" onClick={accept} {...cls.accept}>
            <Check className="size-3.5" />
            {locale.accept}
          </button>
          {(item.reason || item.source) && (
            <Popover trigger="click" placement="bottomRight" title={locale.whyTitle} content={<WhyContent reason={item.reason} source={item.source} confidence={item.confidence} locale={locale} />}>
              <button type="button" aria-label={`${locale.why} ${item.title ?? ''}`} {...cls.why}>
                <Info className="size-3.5" />
              </button>
            </Popover>
          )}
          <button type="button" aria-label={`${locale.dismiss} ${item.title ?? ''}`} title={locale.dismiss} onClick={dismiss} {...cls.dismiss}>
            <X className="size-3.5" />
          </button>
        </span>
      </>
    );
    return itemRender ? itemRender(item, { origin, accept, dismiss }) : origin;
  };

  return (
    <section {...rest} {...slot('root', 'overflow-hidden rounded-lg border border-primary/25 bg-surface text-sm dark:border-primary/30 dark:bg-surface-dark')}>
      <header {...slot('header', 'flex flex-wrap items-center gap-2 border-b border-line bg-primary/[0.05] px-4 py-2.5 dark:border-line-dark dark:bg-primary/10')}>
        <WandSparkles aria-hidden="true" className={slot.cls('icon', 'size-4 text-primary dark:text-primary-light')} style={slot.sty('icon')} data-slot="ai-suggestion-group-icon" />
        <h3 {...slot('title', 'font-semibold')}>{title ?? locale.suggestions(items.length)}</h3>
        {left.length > 0 && (
          <span {...slot('toolbar', 'ml-auto flex items-center gap-1.5')}>
            <Button
              size="small"
              onClick={() => {
                left.forEach((item) => mark(item, 'dismissed'));
                left.forEach((item) => onDismiss?.(item));
              }}
            >
              {locale.dismissAll}
            </Button>
            <Button
              size="small"
              type="primary"
              icon={<Check />}
              onClick={() => {
                left.forEach((item) => mark(item, 'accepted'));
                if (onAcceptAll) onAcceptAll(left);
                else left.forEach((item) => onAccept?.(item));
              }}
            >
              {locale.acceptAll}
            </Button>
          </span>
        )}
      </header>
      {left.length === 0 ? (
        <p {...slot('empty', 'px-4 py-4 text-center text-ink/65 dark:text-ink-dark/65')}>{locale.allDone}</p>
      ) : (
        <ul {...slot('list', 'divide-y divide-line dark:divide-line-dark')}>
          {left.map((item) => (
            <li key={item.key} {...cls.item}>
              {rowContent(item)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

AISuggestion.Group = Group;
