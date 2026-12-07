import { useEffect, useState } from 'react';
import { SHADOW, cx, unless } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { lockScroll, unlockScroll, useEscapeLayer } from '../../lib/overlay.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronUp, Maximize, Minimize, RotateCcw, X };

const TOOL_LABELS = { collapse: 'Collapse', expand: 'Expand', maximize: 'Maximize', restore: 'Restore', reload: 'Reload', close: 'Close' };

const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);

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
      className="flex size-7 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4"
    >
      {icon}
    </button>
  );
  const toolNodes = tools?.map((t, i) => {
    if (t === 'collapse') return toolButton(t, collapsed ? labels.expand : labels.collapse, collapsed ? <ChevronDown /> : <ChevronUp />, toggleCollapse);
    if (t === 'maximize') return toolButton(t, maximized ? labels.restore : labels.maximize, maximized ? <Minimize /> : <Maximize />, () => setMaximized(!maximized));
    if (t === 'reload') return toolButton(t, labels.reload, <RotateCcw className={reloading ? 'animate-spin [animation-direction:reverse]' : undefined} />, reload);
    if (t === 'close') return toolButton(t, labels.close, <X />, close);
    return <span key={i}>{t}</span>;
  });
  const busy = loading || reloading;
  const open = !collapsed || maximized;
  const variant = variantProp ?? (bordered === undefined ? 'elevated' : bordered ? 'outlined' : 'borderless');
  const filled = variant === 'filled';
  // header / action bar dividers: a hairline that suits the card's background
  const divider = filled ? 'border-black/5 dark:border-white/10' : 'border-line dark:border-line-dark';
  return (
    <>
    {maximized && <div aria-hidden="true" onClick={() => setMaximized(false)} className="fixed inset-0 z-[999] bg-black/45" />}
    <div
      role={maximized ? 'dialog' : undefined}
      aria-modal={maximized || undefined}
      {...rest}
      {...slot(
        'root',
        cx(
          maximized ? 'fixed inset-4 z-[1000] flex flex-col overflow-auto sm:inset-8' : 'overflow-hidden',
          filled ? 'bg-page dark:bg-white/5' : 'bg-surface dark:bg-surface-dark',
          'rounded-md',
          (variant === 'outlined' || variant === 'accent') && 'border border-line dark:border-line-dark',
          variant === 'accent' && 'border-l-4',
          variant === 'borderless' && unless(rootUser, 'shadow-sm', SHADOW),
          variant === 'elevated' && unless(rootUser, 'shadow-md shadow-black/5 ring-1 ring-black/5 dark:ring-white/10', SHADOW),
          hoverable && (variant === 'elevated' ? 'transition-shadow hover:shadow-lg' : 'transition-shadow hover:shadow-md')
        ),
        variant === 'accent' ? { borderLeftColor: colorVar(color) } : undefined
      )}
    >
      {(title || extra || toolNodes?.length > 0) && (
        <div
          {...slot(
            'header',
            cx(
              'flex flex-wrap items-center justify-between gap-x-2 gap-y-1',
              open && cx('border-b', divider),
              small ? 'min-h-10 px-3 py-1.5' : 'min-h-14 px-4 py-2'
            )
          )}
        >
          <div {...slot('title', cx('min-w-0 truncate font-semibold', small ? 'text-sm' : 'text-base'))}>{title}</div>
          {(extra || toolNodes?.length > 0) && (
            <div {...slot('extra', 'ml-auto flex shrink-0 flex-wrap items-center gap-1')}>
              {extra}
              {toolNodes?.length > 0 && <span {...slot('tools', cx('flex items-center gap-0.5', extra && 'ml-1'))}>{toolNodes}</span>}
            </div>
          )}
        </div>
      )}
      {open && (
      <div {...slot('body', cx(small ? 'p-3' : 'p-4', maximized && 'flex-1'))}>
        {busy ? (
          <div className="animate-pulse space-y-3" aria-busy="true">
            <div className="h-3 w-3/4 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-3 rounded bg-black/10 dark:bg-white/10" />
            <div className="h-3 w-5/6 rounded bg-black/10 dark:bg-white/10" />
          </div>
        ) : (
          children
        )}
      </div>
      )}
      {open && actions?.length > 0 && (
        <ul
          {...slot(
            'actions',
            cx(
              'flex divide-x border-t',
              filled ? 'divide-black/5 border-black/5 dark:divide-white/10 dark:border-white/10' : 'divide-line border-line bg-page/60 dark:divide-line-dark dark:border-line-dark dark:bg-page-dark/60'
            )
          )}
        >
          {actions.map((a, i) => (
            // each action fills its whole cell, so the hover tint covers the cell and not just the text
            <li
              key={i}
              {...slot('action', 'flex min-h-11 flex-1 items-stretch text-ink/65 dark:text-ink-dark/65 [&>*]:flex [&>*]:h-auto [&>*]:w-full [&>*]:items-center [&>*]:justify-center [&>*]:rounded-none')}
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
