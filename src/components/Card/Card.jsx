import { useEffect, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { CARD_PARTS, cardActionsClass, cardBodyClass, cardHeaderClass, cardRootLook, cardTitleClass, cardToolsClass, cardVariant } from '@klaveriuzent/essential-ui-core/recipes/card.js';
import { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { lockScroll, unlockScroll, useEscapeLayer } from '../../lib/overlay.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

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
export default function Card(props) {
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
    if (result && typeof result.then === 'function') {
      setReloading(true);
      try {
        await result;
      } finally {
        setReloading(false);
      }
    }
  };
  const close = (e) => {
    onClose?.(e);
    if (!e.defaultPrevented) setClosed(true);
  };
  const toolButton = (key, label, icon, onClick) => (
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
    if (t === 'collapse') return toolButton(t, collapsed ? labels.expand : labels.collapse, collapsed ? <ChevronDown /> : <ChevronUp />, toggleCollapse);
    if (t === 'maximize') return toolButton(t, maximized ? labels.restore : labels.maximize, maximized ? <Minimize /> : <Maximize />, () => setMaximized(!maximized));
    if (t === 'reload') return toolButton(t, labels.reload, <RotateCcw className={reloading ? CARD_PARTS.reloading : undefined} />, reload);
    if (t === 'close') return toolButton(t, labels.close, <X />, close);
    return <span key={i}>{t}</span>;
  });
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
      {(title || extra || toolNodes?.length > 0) && (
        <div {...slot('header', cardHeaderClass({ open, filled, small }))}>
          <div {...slot('title', cardTitleClass(small))}>{title}</div>
          {(extra || toolNodes?.length > 0) && (
            <div {...slot('extra', CARD_PARTS.extra)}>
              {extra}
              {toolNodes?.length > 0 && <span {...slot('tools', cardToolsClass(!!extra))}>{toolNodes}</span>}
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
      {open && actions?.length > 0 && (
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
