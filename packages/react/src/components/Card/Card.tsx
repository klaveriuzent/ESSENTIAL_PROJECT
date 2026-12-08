import { useEffect, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CARD_PARTS, cardActionsClass, cardBodyClass, cardHeaderClass, cardRootLook, cardTitleClass, cardToolsClass, cardVariant } from '@klaveriuzent/essential-ui-core/recipes/card.js';
import { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { lockScroll, unlockScroll, useEscapeLayer } from '../../lib/overlay.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import type { CardVariant } from '@klaveriuzent/essential-ui-core/recipes/card.js';

export type { CardVariant };

/** Parts of a Card (classNames / styles keys; data-slot="card-<part>"). */
export type CardPart = 'root' | 'header' | 'title' | 'extra' | 'tools' | 'body' | 'actions' | 'action';

/** A built-in header button of a Card. */
export type CardTool = 'collapse' | 'maximize' | 'reload' | 'close';

/** A theme color or any CSS color. */
export type CardColor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | (string & {});

export interface CardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title' | 'color'>, PartProps<CardPart> {
  /** Card title */
  title?: ReactNode;
  /** Content on the right of the title, e.g. a link or button */
  extra?: ReactNode;
  /** Bottom action bar, split evenly */
  actions?: ReactNode[];
  /** Look: elevated (shadow), outlined (thin border), borderless (light shadow), filled (grey background, no border), accent (colored strip on the left). @default 'elevated' */
  variant?: CardVariant;
  /** Accent strip color: a theme color or any CSS color. @default 'primary' */
  color?: CardColor;
  /** Older prop (true = outlined, false = borderless); variant wins when both are given */
  bordered?: boolean;
  /** Density. @default 'default' */
  size?: 'default' | 'small';
  /** Show a placeholder. @default false */
  loading?: boolean;
  /** Effect when the pointer is over the card. @default false */
  hoverable?: boolean;
  /** Small buttons at the right of the header: 'collapse' folds the body, 'maximize' fills the window (Esc goes back), 'reload' calls onReload, 'close' removes the card; other elements show as is */
  tools?: (CardTool | ReactNode)[];
  /** Body folded (controlled) */
  collapsed?: boolean;
  /** Body folded at first. @default false */
  defaultCollapsed?: boolean;
  /** When folded / unfolded */
  onCollapse?: (collapsed: boolean) => void;
  /** Reload button; when it returns a Promise, the body shows the placeholder until it settles */
  onReload?: () => void | PromiseLike<unknown>;
  /** Close button; e.preventDefault() cancels it */
  onClose?: (e: MouseEvent<HTMLButtonElement>) => void;
  /** Screen reader names of the buttons */
  toolLabels?: ComponentLocaleProp<'Card'>;
  /** Card content */
  children?: ReactNode;
}

const isThenable = (v: unknown): v is PromiseLike<unknown> => !!v && typeof (v as PromiseLike<unknown>).then === 'function';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X };

const TOOL_LABELS = { collapse: 'Collapse', expand: 'Expand', maximize: 'Maximize', restore: 'Restore', reload: 'Reload', close: 'Close' };

/**
 * Content card.
 *
 * @param {React.ReactNode} title
 * @param {React.ReactNode} extra      content on the right of the header (links, buttons)
 * @param {React.ReactNode[]} actions  bottom action bar, items split into equal columns
 * @param {'elevated'|'outlined'|'borderless'|'filled'|'accent'} variant   look: elevated (default) = shadow
 *        without a border, outlined = thin border, borderless = light shadow,
 *        filled = soft grey background without a border, accent = outlined with a thick colored strip on the left (see `color`)
 * @param {string} color               accent strip color: a theme color ('primary', 'success', ...) or any CSS color
 * @param {boolean} bordered           older prop: true = outlined, false = borderless; variant wins when both are given
 * @param {'default'|'small'} size
 * @param {boolean} loading            shows a placeholder instead of the content
 * @param {boolean} hoverable          lifts the card on hover
 * @param {('collapse'|'maximize'|'reload'|'close'|React.ReactNode)[]} tools   small buttons at the right of
 *        the header: collapse folds the body away, maximize fills the window (Esc restores), reload calls
 *        onReload, close removes the card; any element is shown as is
 * @param {boolean} collapsed / defaultCollapsed / onCollapse(collapsed)
 * @param {() => void|Promise} onReload  a returned Promise shows the placeholder until it settles
 * @param {(e) => void} onClose          call e.preventDefault() to keep the card
 * @param {object} toolLabels            screen reader names of the tool buttons
 * @param {object} classNames / styles   class / style per part: root, header, title, extra, tools, body, actions, action
 *                                       (parts carry data-slot="card-<part>")
 * Defaults for every Card can come from <ConfigProvider components={{ Card: {...} }}>.
 */
export default function Card(props: CardProps) {
  const {
  title,
  extra,
  actions,
  variant: variantProp,
  color = 'primary',
  bordered,
  size = 'default',
  loading = false,
  hoverable = false,
  tools,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapse,
  onReload,
  onClose,
  toolLabels,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Card', props);
  const slot = slots('card', { className, style, classNames, styles });
  // the user's classes on the root, for the shadow below (shadow + ring go together)
  const rootUser = cx(classNames?.root, className);
  const { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X } = useIcons(ICONS);
  const small = size === 'small';
  const labels = useComponentLocale('Card', TOOL_LABELS, toolLabels);
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const collapsed = collapsedProp ?? innerCollapsed;
  const [maximized, setMaximized] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [closed, setClosed] = useState(false);
  // a maximized card behaves like a dialog: Esc restores it and the page behind does not scroll
  useEscapeLayer(maximized, () => setMaximized(false));
  useEffect(() => {
    if (!maximized) return undefined;
    lockScroll();
    return unlockScroll;
  }, [maximized]);
  if (closed) return null;

  const toggleCollapse = () => {
    if (collapsedProp === undefined) setInnerCollapsed(!collapsed);
    onCollapse?.(!collapsed);
  };
  const reload = async () => {
    const result = onReload?.();
    if (isThenable(result)) {
      setReloading(true);
      try {
        await result;
      } finally {
        setReloading(false);
      }
    }
  };
  const close = (e: MouseEvent<HTMLButtonElement>) => {
    onClose?.(e);
    if (!e.defaultPrevented) setClosed(true);
  };
  const toolButton = (key: string, label: string, icon: ReactNode, onClick: (e: MouseEvent<HTMLButtonElement>) => void) => (
    <button
      key={key}
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={CARD_PARTS.toolButton}
    >
      {icon}
    </button>
  );
  const toolNodes = tools?.map((t, i) => {
    if (t === 'collapse') return toolButton('collapse', collapsed ? labels.expand : labels.collapse, collapsed ? <ChevronDown /> : <ChevronUp />, toggleCollapse);
    if (t === 'maximize') return toolButton('maximize', maximized ? labels.restore : labels.maximize, maximized ? <Minimize /> : <Maximize />, () => setMaximized(!maximized));
    if (t === 'reload') return toolButton('reload', labels.reload, <RotateCcw className={reloading ? CARD_PARTS.reloading : undefined} />, reload);
    if (t === 'close') return toolButton('close', labels.close, <X />, close);
    return <span key={i}>{t}</span>;
  });
  const hasTools = !!toolNodes && toolNodes.length > 0;
  const busy = loading || reloading;
  const open = !collapsed || maximized;
  const variant = cardVariant(variantProp, bordered);
  const filled = variant === 'filled';
  const look = cardRootLook({ variant, color, hoverable, maximized, rootUser });
  return (
    <>
    {maximized && <div aria-hidden="true" onClick={() => setMaximized(false)} className={CARD_PARTS.backdrop} />}
    <div
      role={maximized ? 'dialog' : undefined}
      aria-modal={maximized || undefined}
      {...rest}
      {...slot('root', look.className, look.style)}
    >
      {(title || extra || hasTools) && (
        <div {...slot('header', cardHeaderClass({ open, filled, small }))}>
          <div {...slot('title', cardTitleClass(small))}>{title}</div>
          {(extra || hasTools) && (
            <div {...slot('extra', CARD_PARTS.extra)}>
              {extra}
              {hasTools && <span {...slot('tools', cardToolsClass(!!extra))}>{toolNodes}</span>}
            </div>
          )}
        </div>
      )}
      {open && (
      <div {...slot('body', cardBodyClass({ small, maximized }))}>
        {busy ? (
          <div className={CARD_PARTS.skeleton} aria-busy="true">
            {CARD_PARTS.skeletonLines.map((line) => (
              <div key={line} className={line} />
            ))}
          </div>
        ) : (
          children
        )}
      </div>
      )}
      {open && !!actions && actions.length > 0 && (
        <ul {...slot('actions', cardActionsClass(filled))}>
          {actions.map((a, i) => (
            // each action fills its whole cell, so the hover tint covers the cell and not just the text
            <li
              key={i}
              {...slot('action', CARD_PARTS.action)}
            >
              {typeof a === 'string' || typeof a === 'number' ? <span>{a}</span> : a}
            </li>
          ))}
        </ul>
      )}
    </div>
    </>
  );
}
