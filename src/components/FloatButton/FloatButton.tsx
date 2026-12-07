import { Children, createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { FileText, Plus, X, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import Badge from '../Badge/Badge.tsx';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { GROUP_DIRECTION, GROUP_HIDDEN_SHIFT, scrollAt } from '@klaveriuzent/essential-ui-core/FloatButton/floatButtonUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

const ArrowUpToLine = createIcon('ArrowUpToLine', [['path', { d: 'M5 3h14' }], ['path', { d: 'm18 13-6-6-6 6' }], ['path', { d: 'M12 7v14' }]]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ArrowUpToLine, FileText, Plus, X };

const DEFAULT_LOCALE = {
  backTop: 'Back to top',
  open: 'Open actions',
  close: 'Close actions',
};

/** Set by FloatButton.Group: its buttons are not positioned on their own and share shape / type. */
const GroupContext = createContext(null);

const THEME = ['primary', 'secondary', 'success', 'info', 'warning', 'danger'];
/** A theme color name or any CSS color. */
const colorVar = (c) => (THEME.includes(c) ? `var(--color-${c})` : c);

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Where a standalone button or group sits: fixed to the window (default) or absolute in a positioned parent. */
const positionClass = (position) => cx(position === 'absolute' ? 'absolute' : 'fixed', 'z-[99]');

/** Default corner (right 24px, bottom 48px) for each axis the caller's style does not place itself. */
const positionStyle = (style = {}) => ({
  ...(style.left === undefined && style.right === undefined && { right: 24 }),
  ...(style.top === undefined && style.bottom === undefined && { bottom: 48 }),
  ...style,
});

/**
 * Circular (or square) button that floats over the page, e.g. "new request" or "help".
 *
 * @param {React.ReactNode} icon            default: a document icon
 * @param {React.ReactNode} description     short text under the icon (best with shape="square")
 * @param {React.ReactNode} tooltip         hint shown on hover
 * @param {'default'|'primary'} type
 * @param {'circle'|'square'} shape
 * @param {{ count?, dot?, color?, overflowCount?, showZero? }} badge   number or dot on the corner
 * @param {string} href / target            renders a link
 * @param {'fixed'|'absolute'} position     fixed to the window (default) or absolute in a positioned
 *                                          parent; move it with style (right / bottom)
 * @param {string} color                    background: a theme color name or any CSS color (white icon)
 * @param {object} classNames / styles      class / style per part: root (the button), icon, description, badge
 *                                          (parts carry data-slot="float-button-<part>"; the badge keeps its own)
 *                                          style places the standalone button (right / bottom); in a group it styles the button
 * Defaults for every FloatButton can come from <ConfigProvider components={{ FloatButton: {...} }}>.
 */
export default function FloatButton(props) {
  const {
  icon,
  description,
  tooltip,
  type: typeProp,
  shape: shapeProp,
  badge,
  href,
  target,
  onClick,
  position = 'fixed',
  color,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest
  } = useComponentProps('FloatButton', props);
  const { FileText } = useIcons(ICONS);
  const group = useContext(GroupContext);
  // standalone: style places the fixed wrapper; in a group it goes on the button itself
  const slot = slots('float-button', { className, style: group ? style : undefined, classNames, styles });
  const shape = shapeProp ?? group?.shape ?? 'circle';
  const type = typeProp ?? group?.type ?? 'default';
  const square = shape === 'square';
  const joined = group?.joined;
  const label = ariaLabel ?? (typeof tooltip === 'string' ? tooltip : typeof description === 'string' ? description : undefined);
  const iconNode = icon ?? (description && square ? null : <FileText />);

  const root = slot(
    'root',
    cx(
    'relative flex cursor-pointer flex-col items-center justify-center gap-0.5 transition-[background-color,box-shadow,color] outline-none select-none',
    'focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-surface-dark',
    '[&_svg]:size-[18px] [&_svg]:shrink-0',
    square ? 'min-h-10 w-10 rounded-lg px-1 py-1.5' : 'size-10 rounded-full',
    color
      ? 'text-white hover:brightness-110'
      : type === 'primary'
      ? 'bg-primary text-white hover:bg-primary/90'
      : 'bg-surface text-ink/80 hover:bg-page hover:text-ink dark:bg-surface-dark dark:text-ink-dark/85 dark:hover:bg-white/10 dark:hover:text-ink-dark',
    joined
      ? 'shadow-none'
      : type === 'primary'
        ? 'shadow-lg shadow-primary/30'
        : 'shadow-lg ring-1 ring-black/5 dark:ring-white/10'
    ),
    color ? { background: colorVar(color) } : undefined
  );

  const content = (
    <>
      {iconNode && <span {...slot('icon', 'flex shrink-0')}>{iconNode}</span>}
      {description && <span {...slot('description', cx('max-w-full truncate leading-tight', square ? 'text-[10px]' : 'text-[9px]'))}>{description}</span>}
    </>
  );

  let node = href ? (
    <a href={href} target={target} rel={target === '_blank' ? 'noreferrer' : undefined} aria-label={label} onClick={onClick} {...root} {...rest}>
      {content}
    </a>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} {...root} {...rest}>
      {content}
    </button>
  );

  if (badge) node = <Badge {...badge} className={cx(badge.className, slot.cls('badge'))} style={slot.sty('badge', badge.style)}>{node}</Badge>;
  if (tooltip) {
    node = (
      <Tooltip title={tooltip} placement={group?.tooltipPlacement ?? 'left'}>
        {node}
      </Tooltip>
    );
  }
  if (group) return node;
  return (
    <div className={positionClass(position)} style={positionStyle(style)}>
      {node}
    </div>
  );
}

/**
 * Several FloatButtons stacked together. Without `trigger` they are always shown (square ones join
 * into one strip); with a trigger they open from a main button.
 *
 * @param {'click'|'hover'} trigger
 * @param {boolean} open / onOpenChange       controlled
 * @param {'top'|'bottom'|'left'|'right'} placement   which way the buttons open (default top)
 * @param {React.ReactNode} icon / closeIcon  main button icon, closed / open
 * @param {'circle'|'square'} shape
 * @param {'default'|'primary'} type          main button look (items: default unless set)
 * @param {'fixed'|'absolute'} position
 * @param {object} classNames / styles        class / style per part: root, trigger (the main button), menu (the
 *                                            buttons it opens); parts carry data-slot="float-button-group-<part>"
 * Defaults can come from <ConfigProvider components={{ 'FloatButton.Group': {...} }}>.
 */
function Group(props) {
  const {
  trigger,
  open: openProp,
  onOpenChange,
  placement = 'top',
  icon,
  closeIcon,
  shape = 'circle',
  type = 'default',
  description,
  tooltip,
  badge,
  position = 'fixed',
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the group element
  } = useComponentProps('FloatButton.Group', props);
  // style places the group (right / bottom), so it stays out of slots and goes on the root as before
  const slot = slots('float-button-group', { className, classNames, styles });
  const { Plus, X } = useIcons(ICONS);
  const locale = useComponentLocale('FloatButton', DEFAULT_LOCALE, localeProp);
  const [inner, setInner] = useState(false);
  const open = openProp ?? inner;
  const rootRef = useRef(null);
  const menuId = useId();
  const leaveTimer = useRef(null);
  const set = (v) => {
    if (openProp === undefined) setInner(v);
    if (v !== open) onOpenChange?.(v);
  };

  useEscapeLayer(!!trigger && open, () => set(false));

  // a click outside closes a click-triggered group
  useEffect(() => {
    if (trigger !== 'click' || !open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) set(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  });

  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  const vertical = placement === 'top' || placement === 'bottom';
  const tooltipPlacement = placement === 'left' || placement === 'right' ? 'top' : 'left';
  const items = Children.toArray(children);

  // always shown: a plain stack, or one joined strip for square buttons
  if (!trigger) {
    const joined = shape === 'square';
    return (
      <GroupContext.Provider value={{ shape, type: undefined, joined, tooltipPlacement }}>
        <div
          role="group"
          aria-label={ariaLabel}
          {...rest}
          {...slot(
            'root',
            cx(
              positionClass(position),
              'flex',
              vertical ? 'flex-col' : 'flex-row',
              // joined: one panel holding the buttons (no overflow clipping, so badges stay visible)
              joined ? 'gap-0.5 rounded-xl bg-surface p-1 shadow-lg ring-1 ring-black/5 dark:bg-surface-dark dark:ring-white/10' : 'gap-3'
            ),
            positionStyle(style)
          )}
        >
          {items}
        </div>
      </GroupContext.Provider>
    );
  }

  const hover = trigger === 'hover';
  return (
    <div
      {...rest}
      ref={rootRef}
      {...slot('root', cx(positionClass(position), 'flex items-center gap-3', GROUP_DIRECTION[placement] ?? GROUP_DIRECTION.top), positionStyle(style))}
      onPointerEnter={
        hover
          ? () => {
              clearTimeout(leaveTimer.current);
              set(true);
            }
          : undefined
      }
      onPointerLeave={hover ? () => (leaveTimer.current = setTimeout(() => set(false), 150)) : undefined}
      onFocus={hover ? () => set(true) : undefined}
      onBlur={hover ? (e) => !e.currentTarget.contains(e.relatedTarget) && set(false) : undefined}
    >
      <GroupContext.Provider value={{ shape, type: 'default', joined: false, tooltipPlacement }}>
        <FloatButton
          icon={open ? (closeIcon ?? <X />) : (icon ?? <Plus />)}
          description={description}
          tooltip={open ? undefined : tooltip}
          badge={open ? undefined : badge}
          type={type}
          className={slot.cls('trigger')}
          style={slot.sty('trigger')}
          data-slot="float-button-group-trigger"
          // its name stays the same (aria-expanded tells open / closed); the tooltip text when there is one
          aria-label={ariaLabel ?? (typeof tooltip === 'string' ? tooltip : open ? locale.close : locale.open)}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => set(hover ? true : !open)}
        />
      </GroupContext.Provider>
      <div
        id={menuId}
        role="group"
        inert={!open || undefined}
        {...slot(
          'menu',
          cx(
            'flex items-center gap-3 transition-[opacity,translate] duration-200 motion-reduce:transition-none',
            GROUP_DIRECTION[placement] ?? GROUP_DIRECTION.top,
            open ? 'translate-x-0 translate-y-0 opacity-100' : cx('pointer-events-none opacity-0', GROUP_HIDDEN_SHIFT[placement] ?? GROUP_HIDDEN_SHIFT.top)
          )
        )}
      >
        <GroupContext.Provider value={{ shape, type: undefined, joined: false, tooltipPlacement }}>{items}</GroupContext.Provider>
      </div>
    </div>
  );
}

/**
 * Appears once the page (or `target`) is scrolled down and scrolls back to the top.
 *
 * @param {number} visibilityHeight    scroll distance before it shows (default 400)
 * @param {() => HTMLElement} target   the scrolling element (default: the window)
 * @param {number} duration            ms of the smooth scroll (default 450; instant with reduced motion)
 * className / style go on the fading wrapper (data-slot="float-button-back-top"); classNames / styles reach its FloatButton.
 * Defaults can come from <ConfigProvider components={{ 'FloatButton.BackTop': {...} }}>.
 */
function BackTop(props) {
  const { visibilityHeight = 400, target, duration = 450, onClick, icon, tooltip, locale: localeProp, position = 'fixed', className, style, ...rest } = useComponentProps('FloatButton.BackTop', props);
  const { ArrowUpToLine } = useIcons(ICONS);
  const locale = useComponentLocale('FloatButton', DEFAULT_LOCALE, localeProp);
  const group = useContext(GroupContext);
  const [visible, setVisible] = useState(false);
  const frame = useRef(0);

  useEffect(() => {
    const el = target?.() ?? window;
    const read = () => (el === window ? window.scrollY : el.scrollTop);
    const check = () => setVisible(read() >= visibilityHeight);
    check();
    el.addEventListener('scroll', check, { passive: true });
    return () => {
      el.removeEventListener('scroll', check);
      cancelAnimationFrame(frame.current);
    };
  }, [target, visibilityHeight]);

  const toTop = (e) => {
    const el = target?.() ?? window;
    const from = el === window ? window.scrollY : el.scrollTop;
    const scrollTo = (y) => (el === window ? window.scrollTo(0, y) : (el.scrollTop = y));
    cancelAnimationFrame(frame.current);
    if (prefersReducedMotion() || duration <= 0) scrollTo(0);
    else {
      const start = performance.now();
      const step = (now) => {
        const y = scrollAt(from, now - start, duration);
        scrollTo(y);
        if (y > 0) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    }
    onClick?.(e);
  };

  const button = (
    <FloatButton
      icon={icon ?? <ArrowUpToLine />}
      tooltip={tooltip}
      aria-label={rest['aria-label'] ?? locale.backTop}
      onClick={toTop}
      tabIndex={visible ? undefined : -1}
      {...rest}
    />
  );

  // stays mounted so it can fade in and out
  const wrap = (node, extra) => (
    <div
      inert={!visible || undefined}
      aria-hidden={!visible || undefined}
      data-slot="float-button-back-top"
      className={cx('transition-[opacity,scale] duration-200 motion-reduce:transition-none', visible ? 'scale-100 opacity-100' : 'pointer-events-none scale-75 opacity-0', extra)}
      style={group ? undefined : positionStyle(style)}
    >
      {node}
    </div>
  );

  if (group) return wrap(button);
  return wrap(<GroupContext.Provider value={{ type: undefined, joined: false, tooltipPlacement: 'left' }}>{button}</GroupContext.Provider>, cx(positionClass(position), className));
}

FloatButton.Group = Group;
FloatButton.BackTop = BackTop;
