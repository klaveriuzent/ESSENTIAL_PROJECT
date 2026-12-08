import { Fragment, useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, Copy, RotateCcw, WandSparkles, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { chunksOf, inlineParts, plainText, toBlocks } from '@klaveriuzent/essential-ui-core/AISummary/aiSummaryUtils.js';
import type { HTMLAttributes, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';

/** Parts of an AISummary (classNames / styles keys; data-slot="ai-summary-<part>"). */
export type AISummaryPart =
  | 'root'
  | 'accent'
  | 'header'
  | 'icon'
  | 'title'
  | 'badge'
  | 'actions'
  | 'body'
  | 'intro'
  | 'skeleton'
  | 'error'
  | 'stopped'
  | 'sources'
  | 'source'
  | 'footer'
  | 'disclaimer'
  | 'feedback';

/** A document the summary is based on: a name, or { title, href?, description? }. */
export type AISummarySource = string | { key?: string; title: ReactNode; href?: string; description?: string };

/** What onGenerate may return: the text, a Promise of it, text chunks as they stream in, or a ReadableStream (fetch(...).body). */
export type AISummaryResult = string | Promise<string> | AsyncIterable<string> | ReadableStream<string | Uint8Array>;

export interface AISummaryProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<AISummaryPart> {
  /** The app's function that makes the summary; gets { signal } for Stop. May return a string, a Promise, an async iterable of text chunks, or a ReadableStream (fetch(...).body). Text supports ## headings, - / 1. lists, **bold** */
  onGenerate?: (options: { signal: AbortSignal }) => AISummaryResult;
  /** Make the summary as soon as it shows. @default false */
  autoGenerate?: boolean;
  /** A summary made earlier, shown as done */
  defaultText?: string;
  /** Panel title. @default 'Summary' */
  title?: ReactNode;
  /** Shows the thumbs; called with the rating and the text */
  onFeedback?: (value: 'up' | 'down', text: string) => void;
  /** After a complete summary */
  onDone?: (text: string) => void;
  /** Note under the summary; false hides it. @default true */
  disclaimer?: boolean | ReactNode;
  /** Documents the summary is based on, shown under it; href makes one a link */
  sources?: AISummarySource[];
  /** Draw one source yourself */
  renderSource?: (source: AISummarySource, index: number) => ReactNode;
  /** Extra buttons in the header, before the built-in ones */
  actions?: ReactNode;
  /** Texts: title, aiGenerated, intro, generate, regenerate, stop, stopped, copy, copied, good, bad, thanks, error, retry, writing, disclaimer, sources */
  locale?: ComponentLocaleProp<'AISummary'>;
}

type SummaryState = 'idle' | 'loading' | 'streaming' | 'done' | 'stopped' | 'error';

const ThumbsUp = createIcon('ThumbsUp', [
  ['path', { d: 'M7 10v12' }],
  ['path', { d: 'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z' }],
]);
const ThumbsDown = createIcon('ThumbsDown', [
  ['path', { d: 'M17 14V2' }],
  ['path', { d: 'M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z' }],
]);
const StopIcon = createIcon('Stop', [['rect', { x: '6', y: '6', width: '12', height: '12', rx: '2' }]]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, CircleAlert, Copy, RotateCcw, Stop: StopIcon, ThumbsDown, ThumbsUp, WandSparkles };

const DEFAULT_LOCALE = {
  title: 'Summary',
  aiGenerated: 'AI-generated',
  intro: 'Get a short summary of this document: what it is about, the amounts, and what needs attention.',
  generate: 'Summarize',
  regenerate: 'Regenerate',
  stop: 'Stop',
  stopped: 'Stopped before the end.',
  copy: 'Copy',
  copied: 'Copied',
  good: 'Helpful',
  bad: 'Not helpful',
  thanks: 'Thanks for the feedback.',
  error: 'The summary could not be made.',
  retry: 'Try again',
  writing: 'Writing the summary…',
  disclaimer: 'Made by AI and may contain mistakes. Check important figures against the document.',
  sources: 'Sources',
};

/** A source as text: a string, or { title, href?, description? }. */
function DefaultSource({ source }: { source: AISummarySource }) {
  if (source == null || typeof source !== 'object' || !('title' in source)) return <span className="px-2 py-0.5">{source}</span>;
  const inner = source.title;
  // a link fills the whole chip, so the hover tint covers it
  return source.href ? (
    <a href={source.href} target="_blank" rel="noreferrer" title={source.description} className="flex px-2 py-0.5 text-primary-strong hover:bg-primary/10 hover:underline dark:text-primary-light">
      {inner}
    </a>
  ) : (
    <span title={source.description} className="px-2 py-0.5">
      {inner}
    </span>
  );
}

/**
 * React keys for the source list: the source's own key, link, title text or the text itself, made unique with a
 * position suffix when two sources share one (before, every text source got the same key).
 */
function sourceKeys(sources: readonly AISummarySource[]): string[] {
  const seen = new Set<string>();
  return sources.map((s, i) => {
    const id = typeof s === 'string' ? s : (s?.key ?? s?.href ?? (typeof s?.title === 'string' ? s.title : undefined));
    let key = id === undefined ? `#${i}` : `s:${id}`;
    if (seen.has(key)) key = `${key}#${i}`;
    seen.add(key);
    return key;
  });
}

/** One line with **bold** spans. */
function Inline({ text }: { text: string }) {
  return inlineParts(text).map((p, i) => (p.bold ? <strong key={i} className="font-semibold text-ink dark:text-ink-dark">{p.text}</strong> : <Fragment key={i}>{p.text}</Fragment>));
}

const caretEl = <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-primary motion-reduce:animate-none" aria-hidden="true" />;

/** Summary text as headings, paragraphs and lists; the caret follows the last block while streaming. */
function Blocks({ text, caret }: { text: string; caret: boolean }) {
  const blocks = toBlocks(text);
  if (!blocks.length) return caret ? <p>{caretEl}</p> : null;
  return blocks.map((b, i) => {
    const tail = caret && i === blocks.length - 1 ? caretEl : null;
    if (b.type === 'heading')
      return (
        <h4 key={i} className="mt-3 text-sm font-semibold text-ink first:mt-0 dark:text-ink-dark">
          <Inline text={b.text} />
          {tail}
        </h4>
      );
    if (b.type === 'list') {
      const List = b.ordered ? 'ol' : 'ul';
      return (
        <List key={i} className={cx('my-2 space-y-1 pl-5', b.ordered ? 'list-decimal' : 'list-disc marker:text-primary')}>
          {b.items.map((item, k) => (
            <li key={k}>
              <Inline text={item} />
              {k === b.items.length - 1 && tail}
            </li>
          ))}
        </List>
      );
    }
    return (
      <p key={i} className="my-2 first:mt-0 last:mb-0">
        <Inline text={b.text} />
        {tail}
      </p>
    );
  });
}

const iconButton =
  'flex size-7 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark';

/**
 * A summary panel for a document (a PO, a quotation, a long comment thread). The text comes from
 * `onGenerate`, a function of the app, e.g. one that asks a language model through your own server;
 * the component never calls a service itself. It may return a string, a Promise of one, an async
 * iterable of text chunks, or a ReadableStream (fetch(...).body) to show the text as it streams in.
 * It receives { signal } (an AbortSignal) so Stop can cancel the request.
 *
 * Text supports light markdown: ## headings, - / 1. lists, **bold**.
 *
 * @param {({ signal }) => string | Promise<string> | AsyncIterable<string> | ReadableStream} onGenerate
 * @param {boolean} autoGenerate     start right away instead of showing the Summarize button
 * @param {string} defaultText       a summary made earlier, shown as done
 * @param {React.ReactNode} title
 * @param {(value: 'up' | 'down', text) => void} onFeedback   shows the thumbs
 * @param {(text) => void} onDone    after a complete summary
 * @param {boolean|React.ReactNode} disclaimer   note under the summary (false hides it)
 * @param {(string | { key?, title, href?, description? })[]} sources   documents the summary is based on, shown under it
 * @param {(source, index) => React.ReactNode} renderSource   draw one source yourself
 * @param {React.ReactNode} actions  extra buttons in the header, before the built-in ones
 * @param {object} classNames / styles   class / style per part: root, accent, header, icon, title, badge, actions,
 *                                       body, intro, skeleton, error, stopped, sources, source, footer, disclaimer,
 *                                       feedback (parts carry data-slot="ai-summary-<part>")
 * Defaults for every AISummary can come from <ConfigProvider components={{ AISummary: {...} }}>.
 */
export default function AISummary(props: AISummaryProps) {
  const {
    onGenerate,
    autoGenerate = false,
    defaultText,
    title,
    onFeedback,
    onDone,
    disclaimer = true,
    sources,
    renderSource,
    actions,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('AISummary', props);
  const slot = slots('ai-summary', { className, style, classNames, styles });
  const { Check, CircleAlert, Copy, RotateCcw, Stop: StopIcon, ThumbsDown, ThumbsUp, WandSparkles } = useIcons(ICONS);
  const locale = useComponentLocale('AISummary', DEFAULT_LOCALE, localeProp);
  const [text, setText] = useState(defaultText ?? '');
  const [state, setState] = useState<SummaryState>(defaultText ? 'done' : 'idle'); // idle | loading | streaming | done | stopped | error
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [copied, setCopied] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const run = useRef(0);

  const generate = async () => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const ticket = ++run.current;
    setText('');
    setFeedback(null);
    setState('loading');
    let acc = '';
    try {
      for await (const chunk of chunksOf(onGenerate?.({ signal: ctrl.signal }))) {
        if (ctrl.signal.aborted || ticket !== run.current) return;
        acc += chunk;
        setText(acc);
        setState('streaming');
      }
      if (ticket !== run.current) return;
      setState('done');
      onDone?.(acc);
    } catch (err) {
      if (ticket !== run.current) return;
      if (ctrl.signal.aborted || (typeof err === 'object' && err !== null && 'name' in err && err.name === 'AbortError')) setState(acc ? 'stopped' : 'idle');
      else setState('error');
    }
  };

  const stop = () => {
    controller.current?.abort();
    run.current += 1; // ignore whatever is still on its way
    setState(text ? 'stopped' : 'idle');
  };

  useEffect(() => {
    if (autoGenerate && !defaultText) generate();
    return () => {
      controller.current?.abort();
    };
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainText(text));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard not allowed: nothing to do */
    }
  };

  const busy = state === 'loading' || state === 'streaming';
  const finished = state === 'done' || state === 'stopped';
  const keysOfSources = sources ? sourceKeys(sources) : [];

  return (
    <section aria-label={typeof title === 'string' ? title : locale.title} {...rest} {...slot('root', 'relative overflow-hidden rounded-lg border border-primary/25 bg-surface text-sm text-ink dark:border-primary/30 dark:bg-surface-dark dark:text-ink-dark')}>
      {/* a thin brand line on top marks AI content at a glance */}
      <span aria-hidden="true" {...slot('accent', 'absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-primary via-sky-400 to-violet-500')} />
      <header {...slot('header', 'flex items-center gap-2 px-4 pt-3.5 pb-2')}>
        <span {...slot('icon', 'flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light')}>
          <WandSparkles className="size-4" />
        </span>
        <h3 {...slot('title', 'font-semibold')}>{title ?? locale.title}</h3>
        {(finished || busy) && (
          <span {...slot('badge', 'rounded-full bg-primary/10 px-2 py-px text-[11px] font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light')}>{locale.aiGenerated}</span>
        )}
        <div {...slot('actions', 'ml-auto flex items-center gap-0.5')}>
          {actions}
          {busy && (
            <button type="button" onClick={stop} className={iconButton} aria-label={locale.stop} title={locale.stop}>
              <StopIcon className="size-4" />
            </button>
          )}
          {finished && (
            <>
              <button type="button" onClick={copy} className={iconButton} aria-label={copied ? locale.copied : locale.copy} title={copied ? locale.copied : locale.copy}>
                {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
              </button>
              <button type="button" onClick={generate} className={iconButton} aria-label={locale.regenerate} title={locale.regenerate}>
                <RotateCcw className="size-4" />
              </button>
            </>
          )}
        </div>
      </header>

      <div aria-live="polite" aria-busy={busy} {...slot('body', 'px-4 pb-3.5 leading-relaxed text-ink/85 dark:text-ink-dark/85')}>
        {state === 'idle' && (
          <div {...slot('intro', 'flex flex-wrap items-center gap-3')}>
            <p className="min-w-0 flex-1 text-ink/65 dark:text-ink-dark/65">{locale.intro}</p>
            <Button type="primary" icon={<WandSparkles />} onClick={generate}>
              {locale.generate}
            </Button>
          </div>
        )}
        {state === 'loading' && (
          <div role="status" aria-label={locale.writing} {...slot('skeleton', 'space-y-2 py-1')}>
            {['w-11/12', 'w-full', 'w-3/4'].map((w) => (
              <div key={w} className={cx('h-3 animate-pulse rounded bg-skeleton motion-reduce:animate-none dark:bg-skeleton-dark', w)} />
            ))}
          </div>
        )}
        {(state === 'streaming' || finished) && <Blocks text={text} caret={state === 'streaming'} />}
        {state === 'stopped' && <p {...slot('stopped', 'mt-2 text-xs text-ink/65 italic dark:text-ink-dark/65')}>{locale.stopped}</p>}
        {state === 'error' && (
          <div {...slot('error', 'flex flex-wrap items-center gap-3 rounded-md bg-danger/[0.07] px-3 py-2 text-danger-strong dark:text-danger-light')}>
            <CircleAlert className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">{locale.error}</span>
            <Button size="small" onClick={generate}>
              {locale.retry}
            </Button>
          </div>
        )}
        {(state === 'streaming' || finished) && sources && sources.length > 0 && (
          <div {...slot('sources', 'mt-3 flex flex-wrap items-center gap-1.5 text-xs')}>
            <span className="text-ink/65 dark:text-ink-dark/65">{locale.sources}:</span>
            <ul className="contents">
              {sources.map((s, i) => (
                <li
                  key={keysOfSources[i]}
                  {...slot('source', 'inline-flex overflow-hidden rounded-md border border-line bg-page/60 text-ink/80 dark:border-line-dark dark:bg-white/5 dark:text-ink-dark/80')}
                >
                  {renderSource ? renderSource(s, i) : <DefaultSource source={s} />}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {finished && (onFeedback || disclaimer) && (
        <footer {...slot('footer', 'flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 py-2 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>
          {disclaimer && <span {...slot('disclaimer', 'min-w-0 flex-1')}>{disclaimer === true ? locale.disclaimer : disclaimer}</span>}
          {onFeedback &&
            (feedback ? (
              <span {...slot('feedback', 'ml-auto')}>{locale.thanks}</span>
            ) : (
              <span {...slot('feedback', 'ml-auto flex items-center gap-0.5')}>
                {(
                  [
                    ['up', ThumbsUp, locale.good],
                    ['down', ThumbsDown, locale.bad],
                  ] as const
                ).map(([v, Icon, label]) => (
                  <button
                    key={v}
                    type="button"
                    aria-label={label}
                    title={label}
                    onClick={() => {
                      setFeedback(v);
                      onFeedback(v, text);
                    }}
                    className={iconButton}
                  >
                    <Icon className="size-3.5" />
                  </button>
                ))}
              </span>
            ))}
        </footer>
      )}
    </section>
  );
}
