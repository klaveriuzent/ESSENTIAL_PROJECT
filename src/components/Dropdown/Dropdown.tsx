import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { arrowStyle, computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { inNestedPopup, useEscapeLayer } from '../../lib/overlay.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronRight };

const DEFAULT_LOCALE = { more: 'More actions' };

/*
 * Dropdown:
 *   <Dropdown menu={{ items, onClick }} trigger={['click']}><Button>Actions</Button></Dropdown>
 * Menu items: { key, label, icon?, danger?, disabled?, extra?, children? } | { type: 'divider' } | { type: 'group', label, children }
 */

const itemClass = (danger, active, disabled) =>
  cx(
    'flex w-full items-center gap-2 rounded px-3 py-1.5 text-left whitespace-nowrap transition-colors outline-none [&_svg]:size-4 [&_svg]:shrink-0',
    disabled
      ? 'cursor-not-allowed opacity-40'
      : danger
        ? 'cursor-pointer text-danger dark:text-danger-light hover:bg-danger/10 focus-visible:bg-danger/10'
        : cx('cursor-pointer hover:bg-black/5 focus-visible:bg-black/5 dark:hover:bg-white/10 dark:focus-visible:bg-white/10', active && 'bg-primary/10 font-medium text-primary-strong dark:text-primary-light')
  );

// Items of this menu level, including those inside a type: 'group', but not those of a submenu.
const LEVEL_ITEMS = [':scope > li > [role=menuitem]', ':scope > li > ul[role=group] > li > [role=menuitem]']
  .map((sel) => sel + ':not([aria-disabled])')
  .join(', ');

/** Moves focus between menu items with the arrow keys. */
function onMenuKeyDown(e) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  // handled here: keep the key from reaching the parent menu of a submenu
  e.stopPropagation();
  const items = [...e.currentTarget.querySelectorAll(LEVEL_ITEMS)];
  const i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  } else if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault();
    items[e.key === 'Home' ? 0 : items.length - 1]?.focus();
  }
}

function MenuList({ items, menu, selectedKeys, onPick, parentKeys = [], nested = false, autoFocus = false, slot }) {
  const [openSub, setOpenSub] = useState(null);
  const listRef = useRef(null);

  // A submenu opened with ArrowRight takes the focus as soon as it is in the DOM.
  useLayoutEffect(() => {
    if (autoFocus) listRef.current?.querySelector(LEVEL_ITEMS)?.focus();
  }, [autoFocus]);

  // A submenu that would leave the screen opens to the left instead, and moves up when it is too low.
  const [fit, setFit] = useState({ left: false, top: 0 });
  useLayoutEffect(() => {
    if (!nested || !listRef.current) return;
    const r = listRef.current.getBoundingClientRect();
    const left = r.right > window.innerWidth - 8 && r.left - r.width - 8 > 0;
    const top = Math.min(0, window.innerHeight - 8 - r.bottom);
    if (left || top) setFit({ left, top });
  }, [nested]);

  return (
    <ul
      ref={listRef}
      role="menu"
      onKeyDown={onMenuKeyDown}
      {...slot(
        'menu',
        cx(
          'min-w-40 rounded-md border border-line bg-surface p-1 text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
          nested && cx('absolute top-0', fit.left ? 'right-full mr-1' : 'left-full ml-1')
        ),
        nested && fit.top ? { top: fit.top } : undefined
      )}
    >
      {items.map((item, i) => {
        if (!item) return null;
        if (item.type === 'divider') return <li key={`d-${i}`} role="separator" {...slot('divider', 'my-1 border-t border-line dark:border-line-dark')} />;
        if (item.type === 'group') {
          return (
            <li key={item.key ?? `g-${i}`} role="presentation" {...slot('group')}>
              <div {...slot('group-title', 'px-3 pt-2 pb-1 text-xs text-ink/65 dark:text-ink-dark/65')}>{item.label}</div>
              <ul role="group">
                {item.children?.map((child) => (
                  <MenuEntry key={child.key} item={child} menu={menu} selectedKeys={selectedKeys} onPick={onPick} parentKeys={parentKeys} openSub={openSub} setOpenSub={setOpenSub} slot={slot} />
                ))}
              </ul>
            </li>
          );
        }
        return (
          <MenuEntry key={item.key} item={item} menu={menu} selectedKeys={selectedKeys} onPick={onPick} parentKeys={parentKeys} openSub={openSub} setOpenSub={setOpenSub} slot={slot} />
        );
      })}
    </ul>
  );
}

function MenuEntry({ item, menu, selectedKeys, onPick, parentKeys, openSub, setOpenSub, slot }) {
  const { ChevronRight } = useIcons(ICONS);
  const hasChildren = item.children?.length > 0;
  const open = openSub === item.key;
  const [byKeyboard, setByKeyboard] = useState(false);
  return (
    <li
      role="presentation"
      className="relative"
      onMouseEnter={() => {
        setByKeyboard(false);
        setOpenSub(hasChildren ? item.key : null);
      }}
    >
      <button
        type="button"
        role="menuitem"
        aria-disabled={item.disabled || undefined}
        aria-haspopup={hasChildren || undefined}
        aria-expanded={hasChildren ? open : undefined}
        onClick={(e) => {
          if (item.disabled) return;
          if (hasChildren) {
            setByKeyboard(e.detail === 0); // detail 0 = Enter / Space rather than a mouse click
            setOpenSub(open ? null : item.key);
          }
          else onPick(item, [item.key, ...[...parentKeys].reverse()], e);
        }}
        onKeyDown={(e) => {
          if (hasChildren && e.key === 'ArrowRight') {
            e.preventDefault();
            setByKeyboard(true);
            setOpenSub(item.key);
          }
        }}
        {...slot('item', itemClass(item.danger, selectedKeys?.includes(item.key), item.disabled))}
      >
        {item.icon}
        <span {...slot('label', 'flex-1')}>{item.label}</span>
        {item.extra && <span {...slot('extra', 'ml-4 text-xs text-ink/65 dark:text-ink-dark/65')}>{item.extra}</span>}
        {hasChildren && <ChevronRight className="!size-3.5 text-ink/65 dark:text-ink-dark/65" />}
      </button>
      {hasChildren && open && (
        <div
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.stopPropagation();
              setOpenSub(null);
              e.currentTarget.previousElementSibling?.focus();
            }
          }}
        >
          <MenuList items={item.children} menu={menu} selectedKeys={selectedKeys} onPick={onPick} parentKeys={[...parentKeys, item.key]} nested autoFocus={byKeyboard} slot={slot} />
        </div>
      )}
    </li>
  );
}

/**
 * @param {{items, onClick?, selectable?, selectedKeys?, defaultSelectedKeys?, onSelect?}} menu
 * @param {('click'|'hover'|'contextMenu')[]} trigger
 * @param {'bottomLeft'|'bottom'|'bottomRight'|'topLeft'|'top'|'topRight'} placement
 * @param {boolean} open                    controlled
 * @param {(open: boolean) => void} onOpenChange
 * @param {boolean} arrow                   small arrow pointing at the trigger
 * @param {(menuNode) => React.ReactNode} popupRender  wrap / replace the menu (dropdownRender also works)
 * @param {boolean} disabled
 * @param {string} popupClassName          class for the popup (same as classNames.popup)
 * @param {object} classNames / styles     class / style per part: root (the trigger wrapper), popup, arrow, menu,
 *                                         item, label, extra, divider, group, group-title
 *                                         (parts carry data-slot="dropdown-<part>")
 * Defaults can come from <ConfigProvider components={{ Dropdown: {...} }}>.
 */
export default function Dropdown(props) {
  const {
  menu,
  trigger = ['hover'],
  placement = 'bottomLeft',
  open: openProp,
  onOpenChange,
  arrow = false,
  popupRender,
  dropdownRender,
  disabled = false,
  popupClassName,
  className,
  style,
  classNames: classNamesProp,
  styles,
  children,
  ...rest
  } = useComponentProps('Dropdown', props);
  const classNames = popupClassName ? { ...classNamesProp, popup: cx(classNamesProp?.popup, popupClassName) } : classNamesProp;
  const slot = slots('dropdown', { className, style, classNames, styles });
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const [pos, setPos] = useState(null);
  const [shownAt, setShownAt] = useState(0); // bumps on every show(), e.g. a new right-click while open
  const [selected, setSelected] = useState(menu?.defaultSelectedKeys ?? []);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const anchor = useRef(null); // rect to align with (trigger, or the cursor for contextMenu)
  const hoverTimer = useRef(null);
  const triggers = [].concat(trigger);
  const render = popupRender ?? dropdownRender;
  const selectedKeys = menu?.selectedKeys ?? selected;

  const setOpen = useCallback(
    (next) => {
      if (openProp === undefined) setInnerOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange]
  );

  const show = (rect) => {
    if (disabled) return;
    anchor.current = rect ?? triggerRef.current.getBoundingClientRect();
    setShownAt((n) => n + 1);
    setOpen(true);
  };
  const hide = useCallback(() => setOpen(false), [setOpen]);

  // Position after the popup has a size; keep it attached on scroll/resize.
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const rect = triggers.includes('contextMenu') && anchor.current?.width === 0 ? anchor.current : triggerRef.current?.getBoundingClientRect();
      const el = popupRef.current;
      if (rect && el) setPos(computePosition(rect, el.offsetWidth, el.offsetHeight, placement, arrow ? 10 : 4));
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, placement, arrow, shownAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes only this menu (not a Modal around it) and gives focus back to the trigger.
  useEscapeLayer(open, () => {
    hide();
    triggerRef.current?.querySelector('button, a, [tabindex]')?.focus();
  });

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) =>
      !triggerRef.current?.contains(e.target) && !popupRef.current?.contains(e.target) && !inNestedPopup(e.target, popupRef.current) && hide();
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, hide]);

  const hoverOpen = () => {
    if (!triggers.includes('hover')) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => show(), 100);
  };
  const hoverClose = () => {
    if (!triggers.includes('hover')) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(hide, 150);
  };

  const pick = (item, keyPath, domEvent) => {
    item.onClick?.({ key: item.key, keyPath, domEvent });
    menu?.onClick?.({ key: item.key, keyPath, item, domEvent });
    if (menu?.selectable) {
      const next = [item.key];
      if (menu.selectedKeys === undefined) setSelected(next);
      menu.onSelect?.({ key: item.key, keyPath, item, selectedKeys: next });
    }
    hide();
  };

  const menuNode = menu?.items ? <MenuList items={menu.items} menu={menu} selectedKeys={menu.selectable ? selectedKeys : undefined} onPick={pick} slot={slot} /> : null;

  return (
    <>
      <span
        {...rest}
        ref={triggerRef}
        {...slot('root', 'inline-flex')}
        onMouseEnter={hoverOpen}
        onMouseLeave={hoverClose}
        onClick={(e) => {
          if (triggers.includes('click')) {
            e.stopPropagation();
            open ? hide() : show();
          }
        }}
        onContextMenu={(e) => {
          if (!triggers.includes('contextMenu')) return;
          e.preventDefault();
          show(new DOMRect(e.clientX, e.clientY, 0, 0));
        }}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || ((e.key === 'Enter' || e.key === ' ') && !triggers.includes('click')))) {
            e.preventDefault();
            show();
            requestAnimationFrame(() => popupRef.current?.querySelector('[role=menuitem]')?.focus());
          }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {children}
      </span>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-popup
            ref={popupRef}
            onMouseEnter={() => triggers.includes('hover') && clearTimeout(hoverTimer.current)}
            onMouseLeave={hoverClose}
            {...slot('popup', 'z-[1050] transition-opacity duration-100 starting:opacity-0', { position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999 })}
          >
            {arrow && pos && (
              <span aria-hidden="true" {...slot('arrow', cx(arrowStyle(pos).className, 'border border-line bg-surface dark:border-line-dark dark:bg-surface-dark'), arrowStyle(pos, 10).style)} />
            )}
            {/* positioned, so it paints over the inner half of the arrow */}
            <div className="relative">{render ? render(menuNode) : menuNode}</div>
          </div>,
          document.body
        )}
    </>
  );
}

/**
 * Button with an attached dropdown arrow (Dropdown.Button).
 * onClick fires for the main button; the arrow opens the menu.
 */
function DropdownButton({ children, onClick, menu, type = 'default', danger, size, disabled, loading, icon: iconProp, trigger = ['click'], placement = 'bottomRight', locale: localeProp, ...rest }) {
  const { ChevronDown } = useIcons(ICONS);
  const icon = iconProp === undefined ? <ChevronDown /> : iconProp;
  const locale = useComponentLocale('Dropdown', DEFAULT_LOCALE, localeProp);
  return (
    <span className="inline-flex [&>*:first-child]:rounded-r-none [&>*:last-child_button]:-ml-px [&>*:last-child_button]:rounded-l-none">
      <Button type={type} danger={danger} size={size} disabled={disabled} loading={loading} onClick={onClick}>
        {children}
      </Button>
      <Dropdown menu={menu} trigger={trigger} placement={placement} disabled={disabled} {...rest}>
        <Button type={type} danger={danger} size={size} disabled={disabled} icon={icon} aria-label={locale.more} />
      </Dropdown>
    </span>
  );
}

Dropdown.Button = DropdownButton;
