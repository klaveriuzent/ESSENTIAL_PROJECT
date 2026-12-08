import { useEffect, useState } from 'react';
import { ChevronRight, Circle } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { getFocusable, moveFocus } from '@klaveriuzent/essential-ui-core/focus.js';
import { useAdminLayout } from '../AdminLayout/AdminLayout.tsx';
import { containsKey, findParentKeys } from '@klaveriuzent/essential-ui-core/AppSidebar/menuUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSVarStyle, PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';

/** Parts of an AppSidebar (classNames / styles keys; data-slot="app-sidebar-<part>"). */
export type AppSidebarPart =
  | 'root'
  | 'brand'
  | 'logo'
  | 'title'
  | 'menu'
  | 'menu-item'
  | 'icon'
  | 'label'
  | 'extra'
  | 'arrow'
  | 'submenu'
  | 'group'
  | 'group-title'
  | 'divider';

/** A clickable menu item (children = submenu). */
export interface MenuItemOption {
  /** Unique key */
  key: string;
  /** Item text */
  label?: ReactNode;
  /** Icon, e.g. icon: <Gauge /> */
  icon?: ReactNode;
  /** Submenu */
  children?: MenuItem[];
  /** Content on the right, e.g. <Badge count={3} /> */
  extra?: ReactNode;
  /** Item cannot be clicked. @default false */
  disabled?: boolean;
  /** Link URL; without it, clicking does not navigate */
  href?: string;
  type?: undefined;
}

/** A titled group of items. */
export interface MenuItemGroup {
  /** 'group' = titled group with children */
  type: 'group';
  /** Unique key */
  key?: string;
  /** Group title */
  label?: ReactNode;
  /** Items of the group */
  children?: MenuItem[];
}

/** A separator line. */
export interface MenuItemDivider {
  /** 'divider' = line */
  type: 'divider';
  /** Unique key */
  key?: string;
}

/** A sidebar menu entry: an item, a titled group, or a divider. */
export type MenuItem = MenuItemOption | MenuItemGroup | MenuItemDivider;

/** What menuItemRender gets next to the item. */
export interface MenuItemRenderInfo {
  /** The item is selected */
  active: boolean;
  /** Its submenu is open */
  open: boolean;
  /** The sidebar is collapsed to icons */
  collapsed: boolean;
  /** Nesting depth, 0 for top-level items */
  level: number;
}

/** What onClick gets. */
export interface AppSidebarClickInfo<T extends MenuItemOption = MenuItemOption> {
  key: string;
  /** The key and its parents' keys, innermost first */
  keyPath: string[];
  item: T;
  domEvent: MouseEvent<HTMLAnchorElement>;
}

/** What onSelect gets. */
export interface AppSidebarSelectInfo<T extends MenuItemOption = MenuItemOption> {
  key: string;
  /** The key and its parents' keys, innermost first */
  keyPath: string[];
  item: T;
  selectedKeys: string[];
}

export interface AppSidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children' | 'title' | 'onClick' | 'onSelect'>, PartProps<AppSidebarPart> {
  /** App name at the top */
  title?: ReactNode;
  /** Image URL or element; without it, the first letter of title is shown */
  logo?: string | ReactNode;
  /** Link of the logo & title. @default '#' */
  href?: string;
  /** Menu items. @default [] */
  items?: MenuItem[];
  /** Selected item (controlled) */
  selectedKeys?: string[];
  /** Initially selected item. @default [] */
  defaultSelectedKeys?: string[];
  /** Open submenus (controlled) */
  openKeys?: string[];
  /** Initially open submenus; defaults to the parents of the selected item */
  defaultOpenKeys?: string[];
  /** Called when a submenu opens/closes */
  onOpenChange?: (openKeys: string[]) => void;
  /** Called when an item is clicked */
  onClick?: { onClick(info: AppSidebarClickInfo): void }['onClick'];
  /** Called when another item gets selected */
  onSelect?: { onSelect(info: AppSidebarSelectInfo): void }['onSelect'];
  /** dark = always dark, light = follows the page theme. @default 'dark' */
  theme?: 'dark' | 'light';
  /** Sidebar width. @default 250 */
  width?: number | string;
  /** Width when collapsed on desktop; 0 = fully hidden. @default 72 */
  collapsedWidth?: number | string;
  /** Content of each menu item next to its icon, e.g. text with a count. The link, keyboard keys and clicks keep working as usual */
  menuItemRender?: { menuItemRender(item: MenuItemOption, info: MenuItemRenderInfo): ReactNode }['menuItemRender'];
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'AppSidebar'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronRight, Circle };

const px = (v: number | string): string => (typeof v === 'number' ? `${v}px` : v);

const DEFAULT_LOCALE = { menu: 'Main menu' };

/**
 * Sidebar (sider + inline menu). Must be used inside AdminLayout.
 *
 * Sizes are chosen so icons are centered in the default collapsed width (72px):
 * nav padding 8px + link padding 16px + 24px icon box.
 *
 * @param {React.ReactNode} title        app name at the top
 * @param {string|React.ReactNode} logo  image URL or element; without it, the first letter of title is shown
 *                                       as a dark letter on a white rounded square (the same mark as the favicon)
 * @param {string} href                  link of the title/logo
 * @param {Array} items                  see the format in menuUtils.js
 * @param {string[]} selectedKeys        selected item (controlled)
 * @param {string[]} defaultSelectedKeys
 * @param {string[]} openKeys            open submenus (controlled)
 * @param {string[]} defaultOpenKeys
 * @param {(openKeys: string[]) => void} onOpenChange
 * @param {({key, keyPath, item, domEvent}) => void} onClick   any item click
 * @param {({key, keyPath, item, selectedKeys}) => void} onSelect  a new item got selected
 * @param {'dark'|'light'} theme         dark = always dark; light = follows the page theme
 * @param {number|string} width
 * @param {number|string} collapsedWidth width when collapsed on desktop; 0 hides the sidebar completely
 * @param {(item, info: { active, open, collapsed, level }) => React.ReactNode} menuItemRender
 *                                       content of a menu item next to its icon (the link, its keys and clicks stay)
 * @param {object} classNames / styles   class / style per part: root, brand, logo, title, menu, menu-item, icon,
 *                                       label, extra, arrow, submenu, group, group-title, divider
 *                                       (parts carry data-slot="app-sidebar-<part>")
 * Defaults can come from <ConfigProvider components={{ AppSidebar: {...} }}>.
 */
export default function AppSidebar(props: AppSidebarProps) {
  const {
  locale: localeProp,
  title,
  logo,
  href = '#',
  items = [],
  selectedKeys: selectedKeysProp,
  defaultSelectedKeys = [],
  openKeys: openKeysProp,
  defaultOpenKeys,
  onOpenChange,
  onClick,
  onSelect,
  theme = 'dark',
  width = 250,
  collapsedWidth = 72,
  menuItemRender,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('AppSidebar', props);
  const slot = slots('app-sidebar', { className, style, classNames, styles });
  const { ChevronRight, Circle } = useIcons(ICONS);
  const locale = useComponentLocale('AppSidebar', DEFAULT_LOCALE, localeProp);
  const { mobileOpen, isMobile, collapsed, animate, open: openSider, closeMobile } = useAdminLayout();
  const [innerSelected, setInnerSelected] = useState(defaultSelectedKeys);
  const selectedKeys = selectedKeysProp ?? innerSelected;
  const activeKey = selectedKeys[0];

  const [innerOpen, setInnerOpen] = useState(() => defaultOpenKeys ?? findParentKeys(items, activeKey) ?? []);
  const openKeys = openKeysProp ?? innerOpen;
  const setOpenKeys = (keys: string[]) => {
    if (openKeysProp === undefined) setInnerOpen(keys);
    onOpenChange?.(keys);
  };

  // Make sure the submenu containing the selected item is open. Keyed on the parent path itself, not
  // on `items`: an items array rebuilt on every render must not reopen a submenu the user closed.
  const parentPath = JSON.stringify(findParentKeys(items, activeKey) ?? []); // JSON keeps number keys numbers
  useEffect(() => {
    const parents: string[] = JSON.parse(parentPath);
    if (openKeysProp !== undefined || !parents.length) return;
    setInnerOpen((prev) => [...new Set([...prev, ...parents])]);
  }, [parentPath, openKeysProp]);

  const mini = collapsed && collapsedWidth !== 0;
  const hidden = collapsed && collapsedWidth === 0;

  const handleClick = (e: MouseEvent<HTMLAnchorElement>, item: MenuItemOption, hasChildren: boolean) => {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    if (hasChildren) {
      e.preventDefault();
      if (mini) {
        // Submenus are invisible in mini mode: expand the sidebar, then open the submenu.
        openSider();
        setOpenKeys([...new Set([...openKeys, item.key])]);
      } else {
        setOpenKeys(openKeys.includes(item.key) ? openKeys.filter((k) => k !== item.key) : [...openKeys, item.key]);
      }
      return;
    }
    if (!item.href) e.preventDefault();
    const keyPath = [item.key, ...(findParentKeys(items, item.key) ?? []).reverse()];
    onClick?.({ key: item.key, keyPath, item, domEvent: e });
    if (item.key !== activeKey) {
      if (selectedKeysProp === undefined) setInnerSelected([item.key]);
      onSelect?.({ key: item.key, keyPath, item, selectedKeys: [item.key] });
    }
    closeMobile();
  };

  const fade = cx('transition-opacity duration-300', mini && 'lg:opacity-0');

  const renderItems = (list: MenuItem[], level: number): ReactNode[] =>
    list.map((item, idx) => {
      if (item.type === 'divider') {
        return <li key={`d-${idx}`} role="separator" {...slot('divider', 'mx-2 my-2 border-t border-line dark:border-line-dark')} />;
      }
      if (item.type === 'group') {
        return (
          <li key={item.key ?? `g-${idx}`} {...slot('group')}>
            <div
              {...slot(
                'group-title',
                cx(
                  'overflow-hidden px-4 pt-3 pb-1 text-xs font-medium tracking-wide whitespace-nowrap text-ink/65 uppercase dark:text-ink-dark/65',
                  mini && 'lg:invisible lg:h-3 lg:p-0'
                )
              )}
            >
              {item.label}
            </div>
            <ul>{renderItems(item.children ?? [], level)}</ul>
          </li>
        );
      }

      const hasChildren = !!item.children && item.children.length > 0;
      const isOpen = openKeys.includes(item.key);
      const isSelected = item.key === activeKey;
      const hasSelectedChild = hasChildren && containsKey(item.children, activeKey);
      const icon = item.icon ?? <Circle className={level > 0 ? '!size-[0.85rem]' : undefined} />;
      const label = typeof item.label === 'string' ? item.label : undefined;

      return (
        <li key={item.key} className="mb-0.5">
          <a
            href={item.href ?? '#'}
            title={mini ? label : undefined}
            aria-expanded={hasChildren ? isOpen : undefined}
            aria-current={isSelected ? 'page' : undefined}
            aria-disabled={item.disabled || undefined}
            tabIndex={item.disabled ? -1 : undefined}
            onClick={(e) => handleClick(e, item, hasChildren)}
            data-selected={isSelected || undefined}
            {...slot(
              'menu-item',
              cx(
                'flex items-center gap-2 rounded-md px-4 py-2 whitespace-nowrap transition-colors',
                item.disabled
                  ? 'cursor-not-allowed opacity-40'
                  : isSelected
                    ? 'bg-primary text-white shadow-sm'
                    : hasSelectedChild || (hasChildren && isOpen)
                      ? 'bg-black/5 text-ink dark:bg-white/10 dark:text-white'
                      : 'hover:bg-black/5 hover:text-ink dark:hover:bg-white/5 dark:hover:text-white'
              )
            )}
          >
            <span {...slot('icon', 'flex w-6 shrink-0 justify-center [&_svg]:size-[1.15rem] [&_svg]:stroke-[1.75]')}>{icon}</span>
            <span className={cx('flex min-w-0 flex-1 items-center gap-2', fade)}>
              <span {...slot('label', 'truncate')}>
                {menuItemRender ? menuItemRender(item, { active: isSelected, open: isOpen, collapsed: mini, level }) : item.label}
              </span>
              {item.extra && <span {...slot('extra', 'ml-auto flex shrink-0')}>{item.extra}</span>}
              {hasChildren && (
                <ChevronRight
                  data-slot="app-sidebar-arrow"
                  className={slot.cls('arrow', cx('size-4 shrink-0 transition-transform duration-300', isOpen && 'rotate-90', !item.extra && 'ml-auto'))}
                  style={slot.sty('arrow')}
                />
              )}
            </span>
          </a>

          {hasChildren && (
            // grid-rows 0fr -> 1fr trick: animates open/close without knowing the content height.
            <div
              {...slot('submenu', cx('grid transition-[grid-template-rows] duration-300 ease-in-out', isOpen && !mini ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'))}
              // closed submenus are only squeezed to 0 height: keep their links out of the Tab order
              inert={!(isOpen && !mini) || undefined}
            >
              <ul className="overflow-hidden pt-0.5">{renderItems(item.children ?? [], level + 1)}</ul>
            </div>
          )}
        </li>
      );
    });

  /**
   * Arrow keys in the menu : Up / Down / Home / End move between visible items,
   * Right opens a submenu, Left closes it or goes back to the parent item.
   */
  const onNavKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const links = getFocusable(e.currentTarget).filter((el) => el.matches('a'));
    if (moveFocus(e, links)) return e.preventDefault();
    const a = document.activeElement;
    if (!(a instanceof HTMLElement) || !links.includes(a)) return;
    const expanded = a.getAttribute('aria-expanded');
    if (e.key === 'ArrowRight' && expanded === 'false') {
      e.preventDefault();
      a.click();
    } else if (e.key === 'ArrowLeft') {
      const parent = a.parentElement?.parentElement?.closest('li')?.querySelector<HTMLElement>(':scope > a');
      if (expanded === 'true') a.click();
      else if (parent) parent.focus();
      else return;
      e.preventDefault();
    }
  };

  // Off-screen (closed on mobile) or zero width: nothing inside may take the focus.
  const offscreen = isMobile ? !mobileOpen : hidden;
  const rootVars: CSSVarStyle = { '--sider-width': px(width), '--sider-collapsed-width': px(collapsedWidth) };

  return (
    <aside
      {...rest}
      inert={offscreen || undefined}
      {...slot(
        'root',
        cx(
        theme === 'dark' && 'dark',
        // mobile: floats on the left, slides off-screen when closed
        'fixed inset-y-0 left-0 z-40 flex w-(--sider-width) max-w-[85vw] shrink-0 flex-col overflow-hidden shadow-lg',
        mobileOpen ? 'translate-x-0' : '-translate-x-full',
        // desktop: sticks to the left, full / collapsed / hidden width
        'lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:max-w-none lg:translate-x-0',
        mini ? 'lg:w-(--sider-collapsed-width)' : hidden ? 'lg:w-0' : 'lg:w-(--sider-width)',
        'bg-sidebar text-ink/80 dark:bg-sidebar-dark dark:text-ink-dark/80',
        animate && 'transition-[width,translate] duration-300 ease-in-out'
        ),
        rootVars
      )}
    >
      <a href={href} {...slot('brand', 'flex h-[57px] shrink-0 items-center gap-3 overflow-hidden px-5 whitespace-nowrap')}>
        {typeof logo === 'string' ? (
          <img src={logo} alt="" {...slot('logo', 'size-8 shrink-0 rounded-full object-cover')} />
        ) : logo ? (
          <span {...slot('logo', 'flex size-8 shrink-0 items-center justify-center')}>{logo}</span>
        ) : (
          <span {...slot('logo', 'flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-lg leading-none font-bold text-gray-900 shadow-sm ring-1 ring-black/10')}>
            {typeof title === 'string' ? title[0] : 'A'}
          </span>
        )}
        <span {...slot('title', cx('text-xl font-light text-ink/85 dark:text-ink-dark/85', fade))}>{title}</span>
      </a>

      <nav aria-label={locale.menu} onKeyDown={onNavKeyDown} {...slot('menu', 'flex-1 overflow-x-hidden overflow-y-auto px-2 py-2')}>
        <ul>{renderItems(items, 0)}</ul>
      </nav>
    </aside>
  );
}
