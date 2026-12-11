import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { copyText } from '@klaveriuzent/essential-ui-core/recipes/code-block.js';
import {
  TYPOGRAPHY_COPY,
  TYPOGRAPHY_DECORATION,
  TYPOGRAPHY_EXPAND,
  TYPOGRAPHY_ROOT,
  decorationTags,
  ellipsisLook,
  ellipsisRows,
  linkClass,
  normalizeCopyable,
  normalizeEllipsis,
  paragraphClass,
  textClass,
  titleClass,
  titleLevel,
} from '@klaveriuzent/essential-ui-core/recipes/typography.js';
import type { TitleLevel, TypographyPart, TypographyType } from '@klaveriuzent/essential-ui-core/recipes/typography.js';
import { Check, Copy } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Tooltip from '../Tooltip/Tooltip.tsx';
import type { AnchorHTMLAttributes, CSSProperties, HTMLAttributes, MouseEvent, ReactNode } from 'react';

export type { TitleLevel, TypographyPart, TypographyType };

const DEFAULT_LOCALE = {
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  expand: 'more',
  collapse: 'less',
};

const ICONS = { Check, Copy };

/** Copy button settings (copyable={...}). */
export interface TypographyCopyable {
  /** Text to copy. @default the text shown */
  text?: string | (() => string | Promise<string>);
  /** Called after copying. */
  onCopy?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Button icons: [before, after copying]. */
  icon?: [ReactNode, ReactNode];
  /** Tooltips: [before, after copying]; false for none. @default [locale.copy, locale.copied] */
  tooltips?: false | [ReactNode, ReactNode];
}

/** Ellipsis settings of Paragraph and Title (ellipsis={...}). */
export interface TypographyEllipsis {
  /** Lines shown before the cut. @default 1 */
  rows?: number;
  /** A "more" button opens the full text; 'collapsible' also adds "less" to close it again. */
  expandable?: boolean | 'collapsible';
  /** The text is open (controlled). */
  expanded?: boolean;
  /** Text of the button: a node, or a function of the open state. @default locale.expand / locale.collapse */
  symbol?: ReactNode | ((expanded: boolean) => ReactNode);
  /** Full text in a tooltip while it is cut: true shows the content itself. */
  tooltip?: boolean | ReactNode;
  /** Opened or closed by the button. */
  onExpand?: (event: MouseEvent<HTMLElement>, info: { expanded: boolean }) => void;
  /** Called when the text gets cut or stops being cut (after a resize). */
  onEllipsis?: (ellipsis: boolean) => void;
}

/** Ellipsis settings of Text: one line only. */
export interface TextEllipsis {
  /** Full text in a tooltip while it is cut: true shows the content itself. */
  tooltip?: boolean | ReactNode;
}

interface TypographyCommon extends PartProps<TypographyPart> {
  /** Color by meaning. */
  type?: TypographyType;
  /** Greyed out and not selectable. @default false */
  disabled?: boolean;
  /** Highlighted with a marker. @default false */
  mark?: boolean;
  /** Inline code. @default false */
  code?: boolean;
  /** A keyboard key. @default false */
  keyboard?: boolean;
  /** Underlined. @default false */
  underline?: boolean;
  /** Struck through. @default false */
  delete?: boolean;
  /** Bold. @default false */
  strong?: boolean;
  /** Italic. @default false */
  italic?: boolean;
  /** A copy button after the text. */
  copyable?: boolean | TypographyCopyable;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
  children?: ReactNode;
}

export interface TextProps extends TypographyCommon, Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Cut to one line with "…". */
  ellipsis?: boolean | TextEllipsis;
}

export interface ParagraphProps extends TypographyCommon, Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Cut after some lines with "…"; can open. */
  ellipsis?: boolean | TypographyEllipsis;
}

export interface TitleProps extends TypographyCommon, Omit<HTMLAttributes<HTMLHeadingElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Heading level: h1 to h5. @default 1 */
  level?: TitleLevel;
  /** Cut after some lines with "…"; can open. */
  ellipsis?: boolean | TypographyEllipsis;
}

export interface LinkProps
  extends Omit<TypographyCommon, 'type' | 'mark' | 'keyboard' | 'code'>,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Cut to one line with "…". */
  ellipsis?: boolean | TextEllipsis;
}

export interface TypographyProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<'root'> {
  children?: ReactNode;
}

interface BaseOptions {
  tag: string;
  root: string;
  inline: boolean;
  rest: Record<string, unknown>;
  ellipsis?: boolean | TypographyEllipsis | TextEllipsis;
  /** Expanding allowed (Paragraph, Title). */
  multiline: boolean;
}

/** The shared body of Title / Text / Paragraph / Link. */
function useBase(props: TypographyCommon, { tag, root, inline, rest, ellipsis: ellipsisProp, multiline }: BaseOptions): ReactNode {
  const { mark, code, keyboard, underline, delete: del, strong, italic, copyable, locale: localeProp, className, style, classNames, styles, children } = props;
  const locale = useComponentLocale('Typography', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const slot = slots('typography', { className, style, classNames, styles });
  const ellipsis = normalizeEllipsis<TypographyEllipsis>(ellipsisProp as boolean | TypographyEllipsis | undefined);
  const copy = normalizeCopyable<TypographyCopyable>(copyable);
  const contentRef = useRef<HTMLSpanElement>(null);

  const [innerExpanded, setInnerExpanded] = useState(false);
  const expanded = multiline ? (ellipsis?.expanded ?? innerExpanded) : false;
  const rows = multiline ? ellipsisRows(ellipsis?.rows) : 1;
  const cut = !!ellipsis && !expanded;

  // whether the text is really cut (so "more" and the tooltip only show then)
  const [overflow, setOverflow] = useState(false);
  const onEllipsis = ellipsis?.onEllipsis;
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!cut || !el) {
      setOverflow(false);
      return;
    }
    const measure = () => {
      const next = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
      setOverflow((prev) => {
        if (prev !== next) onEllipsis?.(next);
        return next;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cut, rows, children]); // eslint-disable-line react-hooks/exhaustive-deps

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const doCopy = async (e: MouseEvent<HTMLButtonElement>) => {
    e.persist?.();
    const source = copy?.text;
    const text = typeof source === 'function' ? await source() : (source ?? contentRef.current?.textContent ?? '');
    const ok = await copyText(String(text));
    setCopyState(ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopyState('idle'), 2000);
    if (ok) copy?.onCopy?.(e);
  };

  const toggle = (e: MouseEvent<HTMLElement>) => {
    const next = !expanded;
    if (ellipsis?.expanded === undefined) setInnerExpanded(next);
    ellipsis?.onExpand?.(e, { expanded: next });
  };

  // decorations as their own elements, outermost first
  let body: ReactNode = children;
  for (const t of decorationTags({ mark, code, keyboard, underline, delete: del, strong, italic }).reverse()) {
    body = createElement(t, { className: TYPOGRAPHY_DECORATION[t] }, body);
  }

  const look = cut ? ellipsisLook(rows, inline) : null;
  let content: ReactNode = (
    <span ref={contentRef} {...slot('content', look?.className, look?.style as CSSProperties | undefined)}>
      {body}
    </span>
  );
  const tip = ellipsis && 'tooltip' in ellipsis ? ellipsis.tooltip : undefined;
  if (cut && tip && overflow) content = <Tooltip title={tip === true ? children : tip}>{content}</Tooltip>;

  const expandable = multiline && ellipsis?.expandable;
  const showExpand = expandable && (expanded ? expandable === 'collapsible' : overflow);
  const symbol = ellipsis?.symbol;
  const expandText = typeof symbol === 'function' ? symbol(expanded) : (symbol ?? (expanded ? locale.collapse : locale.expand));

  const copyTips = copy?.tooltips === false ? null : (copy?.tooltips ?? [locale.copy, locale.copied]);
  const copyLabel = copyState === 'copied' ? locale.copied : copyState === 'failed' ? locale.copyFailed : locale.copy;
  const copyIcon = copyState === 'copied' ? (copy?.icon?.[1] ?? <icons.Check aria-hidden="true" />) : (copy?.icon?.[0] ?? <icons.Copy aria-hidden="true" />);
  let copyButton: ReactNode = copy ? (
    <button type="button" aria-label={copyLabel} onClick={doCopy} {...slot('copy', TYPOGRAPHY_COPY)}>
      {copyIcon}
    </button>
  ) : null;
  if (copyButton && copyTips) copyButton = <Tooltip title={copyState === 'copied' ? copyTips[1] : copyTips[0]}>{copyButton}</Tooltip>;

  // a cut block keeps its buttons on the last line, next to the "…"
  const actionsBesideCut = cut && !inline && (showExpand || copy);
  return createElement(
    tag,
    { ...rest, ...slot('root', cx(root, actionsBesideCut && 'flex items-end')) },
    <>
      {content}
      {showExpand && (
        <button type="button" aria-expanded={expanded} onClick={toggle} {...slot('expand', cx(TYPOGRAPHY_EXPAND, actionsBesideCut && 'shrink-0'))}>
          {expandText}
        </button>
      )}
      {copyButton}
      <span className="sr-only" aria-live="polite">
        {copyState === 'copied' ? locale.copied : copyState === 'failed' ? locale.copyFailed : ''}
      </span>
    </>
  );
}

/** Keys of the shared props: they never reach the DOM element. */
const COMMON_KEYS = ['type', 'disabled', 'mark', 'code', 'keyboard', 'underline', 'delete', 'strong', 'italic', 'copyable', 'ellipsis', 'locale', 'className', 'style', 'classNames', 'styles', 'children', 'level'];

/** The props left for the DOM element. */
function domRest(p: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) if (!COMMON_KEYS.includes(k)) out[k] = v;
  return out;
}

function Text(props: TextProps) {
  const p = useComponentProps('Typography.Text', props);
  return useBase(p, { tag: 'span', root: textClass(p.type, p.disabled), inline: true, rest: { ...domRest(p), 'aria-disabled': p.disabled || undefined }, ellipsis: p.ellipsis, multiline: false });
}

function Paragraph(props: ParagraphProps) {
  const p = useComponentProps('Typography.Paragraph', props);
  return useBase(p, { tag: 'div', root: paragraphClass(p.type, p.disabled), inline: false, rest: { ...domRest(p), 'aria-disabled': p.disabled || undefined }, ellipsis: p.ellipsis, multiline: true });
}

function Title(props: TitleProps) {
  const p = useComponentProps('Typography.Title', props);
  const n = titleLevel(p.level ?? 1);
  return useBase(p, { tag: `h${n}`, root: titleClass(n, p.type, p.disabled), inline: false, rest: { ...domRest(p), 'aria-disabled': p.disabled || undefined }, ellipsis: p.ellipsis, multiline: true });
}

function Link(props: LinkProps) {
  const p = useComponentProps('Typography.Link', props);
  const { href, onClick, ...rest } = domRest(p) as Record<string, unknown> & Pick<LinkProps, 'href' | 'onClick' | 'target' | 'rel'>;
  // a disabled link has no href (not followed, not in the tab order) and says so to screen readers
  const linkRest = p.disabled
    ? { ...rest, role: 'link', 'aria-disabled': true, onClick: (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault() }
    : { ...rest, href, onClick, rel: rest.target === '_blank' ? (rest.rel ?? 'noopener noreferrer') : rest.rel };
  return useBase(p, { tag: 'a', root: linkClass(p.disabled), inline: true, rest: linkRest, ellipsis: p.ellipsis, multiline: false });
}

/**
 * Text styles of a page: Typography.Title for headings (h1 to h5), Typography.Text for inline text,
 * Typography.Paragraph for blocks of text, Typography.Link for links. Each one can take a color by meaning
 * (type), decorations (strong, italic, underline, delete, mark, code, keyboard), a copy button
 * (copyable) and an ellipsis (Paragraph and Title: after some lines, with a "more" button).
 * The Typography wrapper itself is an <article> with the body text color.
 * Defaults can come from <ConfigProvider components={{ 'Typography.Text': {...}, ... }}>.
 */
function Typography(props: TypographyProps) {
  const { className, style, classNames, styles, children, ...rest } = useComponentProps('Typography', props);
  const slot = slots('typography', { className, style, classNames, styles });
  return (
    <article {...rest} {...slot('root', TYPOGRAPHY_ROOT)}>
      {children}
    </article>
  );
}

Typography.Text = Text;
Typography.Paragraph = Paragraph;
Typography.Title = Title;
Typography.Link = Link;

export default Typography;
