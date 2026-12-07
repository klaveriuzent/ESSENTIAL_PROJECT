import { useEffect, useState } from 'react';
import { ChevronDown, Maximize, Menu, Minimize, Moon, Sun } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useAdminLayout } from '../AdminLayout/AdminLayout.jsx';
import Avatar, { initialsOf } from '../Avatar/Avatar.jsx';
import Badge from '../Badge/Badge.jsx';
import Dropdown from '../Dropdown/Dropdown.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, Maximize, Menu, Minimize, Moon, Sun };

const DEFAULT_LOCALE = { toggleSidebar: 'Toggle sidebar', toggleFullscreen: 'Toggle fullscreen' };

const iconButton =
  'relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-[1.15rem]';

/** Icon button with an optional Badge; a link when `href` is set. */
function HeaderAction({ icon, title, badge, href, onClick, slot }) {
  const content = badge ? <Badge {...badge}>{icon}</Badge> : icon;
  const part = slot ? slot('action', iconButton) : { className: iconButton };
  return href ? (
    <a href={href} title={title} aria-label={title} {...part}>
      {content}
    </a>
  ) : (
    <button type="button" title={title} aria-label={title} onClick={onClick} {...part}>
      {content}
    </button>
  );
}

// iPhone Safari has no element fullscreen API: the button is left out there (and during SSR).
const canFullscreen = () => typeof document !== 'undefined' && !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;

function FullscreenButton({ slot }) {
  const { Maximize, Minimize } = useIcons(ICONS);
  const locale = useComponentLocale('AppHeader', DEFAULT_LOCALE);
  const [isFull, setIsFull] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);

  useEffect(() => {
    const onChange = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = () => {
    // The browser may refuse (e.g. inside an iframe without fullscreen permission); ignore it.
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    p?.catch(() => {});
  };

  if (!canFullscreen()) return null;
  return <HeaderAction icon={isFull ? <Minimize /> : <Maximize />} title={locale.toggleFullscreen} onClick={toggle} slot={slot} />;
}

/** User dropdown, built on Dropdown; `menu` is the Dropdown menu prop: { items, onClick }. */
function UserMenu({ user, menu, slot }) {
  const { ChevronDown } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const avatar = (className) => (
    <Avatar src={user.src} className={className}>
      {initialsOf(user.name)}
    </Avatar>
  );

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      menu={menu?.items?.length ? menu : undefined}
      onOpenChange={setOpen}
      popupRender={(menuNode) => (
        <div className="w-64 overflow-hidden rounded-md border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark">
          <div className="flex items-center gap-3 px-4 py-3">
            {avatar('size-10 text-sm')}
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              {user.description && <p className="truncate text-sm text-ink/65 dark:text-ink-dark/65">{user.description}</p>}
            </div>
          </div>
          {menuNode && (
            // the menu keeps its items but drops its own box, since this card is the box
            <div className="border-t border-line p-1 dark:border-line-dark [&>ul]:border-0 [&>ul]:p-0 [&>ul]:shadow-none">{menuNode}</div>
          )}
        </div>
      )}
    >
      <button
        type="button"
        {...slot('user', 'inline-flex h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-ink/75 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/75 dark:hover:bg-white/10 dark:hover:text-ink-dark')}
      >
        {avatar('size-8 text-xs')}
        <span className="hidden max-w-40 truncate md:inline">{user.name}</span>
        <ChevronDown className={cx('size-4 shrink-0 transition-transform', open && 'rotate-180')} />
      </button>
    </Dropdown>
  );
}


/**
 * Page header (top navbar). Must be used inside AdminLayout.
 *
 * @param {{key, label, href?, onClick?}[]} menuItems   links on the left (hidden on small screens)
 * @param {string[]} selectedKeys             highlighted menuItems
 * @param {{key?, icon, title, href?, onClick?, badge?}[]} actions  icon buttons on the right; badge = Badge props
 * @param {{name: string, src?: string, description?: React.ReactNode}} user  shows the user menu
 * @param {{items: object[], onClick?: ({key}) => void}} userMenu  dropdown items, Dropdown `menu` shape
 * @param {boolean} showFullscreen
 * @param {'light'|'dark'} theme             current theme, for the light / dark button
 * @param {(theme: 'light'|'dark') => void} onThemeChange   shows a light / dark button next to fullscreen;
 *                                            pass the new theme on to AdminLayout's `theme` (and save it)
 * @param {(item, info: { active }) => React.ReactNode} menuItemRender   content of a menuItems link
 * @param {object} classNames / styles   class / style per part: root, toggle, menu, menu-item, actions, action, user
 *                                       (parts carry data-slot="app-header-<part>")
 * Defaults can come from <ConfigProvider components={{ AppHeader: {...} }}>.
 * @param children  free content on the right, before the actions (e.g. a search box)
 */
export default function AppHeader(props) {
  const {
  locale: localeProp,
  menuItems = [],
  selectedKeys = [],
  actions = [],
  user,
  userMenu,
  showFullscreen = true,
  theme = 'light',
  onThemeChange,
  menuItemRender,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest
  } = useComponentProps('AppHeader', props);
  const slot = slots('app-header', { className, style, classNames, styles });
  const { Menu, Moon, Sun } = useIcons(ICONS);
  const locale = useComponentLocale('AppHeader', DEFAULT_LOCALE, localeProp);
  const dark = theme === 'dark';
  const themeLabel = dark ? 'Switch to light mode' : 'Switch to dark mode';
  const { toggle } = useAdminLayout();

  return (
    <header {...rest} {...slot('root', 'sticky top-0 z-20 flex h-[57px] shrink-0 items-center gap-1 border-b border-line bg-surface px-2 dark:border-line-dark dark:bg-surface-dark')}>
      <button type="button" {...slot('toggle', iconButton)} onClick={toggle} aria-label={locale.toggleSidebar}>
        <Menu className="!size-5" />
      </button>
      {menuItems.length > 0 && (
        <nav {...slot('menu', 'hidden items-center md:flex')}>
          {menuItems.map((m) => {
            const selected = selectedKeys.includes(m.key);
            return (
              <a
                key={m.key}
                href={m.href ?? '#'}
                // without href it is an action: do not jump to "#" (top of page / hash-router root)
                onClick={(e) => {
                  if (!m.href) e.preventDefault();
                  m.onClick?.(e);
                }}
                aria-current={selected ? 'page' : undefined}
                {...slot(
                  'menu-item',
                  cx(
                    'rounded-md px-3 py-2 transition-colors hover:bg-black/5 dark:hover:bg-white/10',
                    selected
                      ? 'font-medium text-ink dark:text-ink-dark'
                      : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
                  )
                )}
              >
                {menuItemRender ? menuItemRender(m, { active: selected }) : m.label}
              </a>
            );
          })}
        </nav>
      )}

      <div {...slot('actions', 'ml-auto flex min-w-0 items-center gap-1')}>
        {children}
        {actions.map(({ key, ...a }, i) => (
          <HeaderAction key={key ?? a.title ?? i} {...a} slot={slot} />
        ))}
        {onThemeChange && (
          <button type="button" title={themeLabel} aria-label={themeLabel} onClick={() => onThemeChange(dark ? 'light' : 'dark')} {...slot('action', iconButton)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        )}
        {showFullscreen && <FullscreenButton slot={slot} />}
        {user && <UserMenu user={user} menu={userMenu} slot={slot} />}
      </div>
    </header>
  );
}
