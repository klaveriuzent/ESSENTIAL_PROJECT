import { useState } from 'react';
import { Bell, CheckCheck, CircleAlert, CircleCheck, CircleX, Inbox, Info } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { fullTime, groupByDay, relativeTime } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Badge from '../Badge/Badge.tsx';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { Placement } from '@klaveriuzent/essential-ui-core/floating.js';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';
import type { HTMLAttributes, ReactNode } from 'react';

/** Key of a notification. */
export type NotificationCenterKey = string | number;

/** Kind of a notification; gives a colored icon. */
export type NotificationCenterItemType = 'info' | 'success' | 'warning' | 'error';

/** One notification of a NotificationCenter. */
export interface NotificationCenterItem {
  /** Unique key */
  key: NotificationCenterKey;
  /** Title */
  title?: ReactNode;
  /** Text under the title */
  description?: ReactNode;
  /** When it happened (Date, timestamp or date string); shown as a relative time */
  time?: DateInput;
  /** Already read */
  read?: boolean;
  /** Kind; gives a colored icon */
  type?: NotificationCenterItemType;
  /** Own icon instead of the type icon */
  icon?: ReactNode;
  /** For notifications from people: an avatar instead of the icon */
  avatar?: { name: string; src?: string };
}

/** What itemRender gets besides the item. */
export interface NotificationCenterItemRenderInfo {
  /** The item is read */
  read: boolean;
  /** The built-in content */
  origin: ReactNode;
}

/** Parts of a NotificationCenter (classNames / styles keys; data-slot="notification-center-<part>"). */
export type NotificationCenterPart =
  | 'root'
  | 'trigger'
  | 'badge'
  | 'popup'
  | 'header'
  | 'title'
  | 'count'
  | 'read-all'
  | 'tabs'
  | 'tab'
  | 'list'
  | 'group'
  | 'group-title'
  | 'item'
  | 'item-icon'
  | 'item-content'
  | 'item-title'
  | 'item-description'
  | 'item-time'
  | 'item-dot'
  | 'empty'
  | 'footer';

export interface NotificationCenterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<NotificationCenterPart> {
  /** Notifications; type gives a colored icon, avatar for notifications from people. @default [] */
  items?: NotificationCenterItem[];
  /** A notification was opened (it is marked read too) */
  onItemClick?: (item: NotificationCenterItem) => void;
  /** Notifications became read; without it the component keeps read state itself */
  onRead?: (keys: NotificationCenterKey[]) => void;
  /** "Mark all as read" was clicked */
  onReadAll?: () => void;
  /** Shows a "View all" link at the bottom */
  onViewAll?: () => void;
  /** Today / Yesterday / Earlier this week / Older groups. @default true */
  groupByDay?: boolean;
  /** All / Unread tabs. @default true */
  tabs?: boolean;
  /** Number on the bell. @default unread count */
  count?: number;
  /** Highest height of the list before it scrolls. @default '26rem' */
  maxHeight?: number | string;
  /** Panel title. @default 'Notifications' */
  title?: ReactNode;
  /** Panel open (controlled) */
  open?: boolean;
  /** Called when the panel opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Panel position. @default 'bottomRight' */
  placement?: Placement;
  /** Own trigger instead of the bell */
  children?: ReactNode;
  /** Draw one notification's content yourself; it stays inside the clickable row. origin is the built-in content */
  itemRender?: (item: NotificationCenterItem, info: NotificationCenterItemRenderInfo) => ReactNode;
  /** Texts and lang for relative times */
  locale?: ComponentLocaleProp<'NotificationCenter'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Bell, CheckCheck, CircleAlert, CircleCheck, CircleX, Inbox, Info };

const DEFAULT_LOCALE = {
  title: 'Notifications',
  markAllRead: 'Mark all as read',
  all: 'All',
  unread: 'Unread',
  viewAll: 'View all notifications',
  empty: "You're all caught up",
  emptyUnread: 'No unread notifications',
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Earlier this week',
  older: 'Older',
  newCount: (n: number) => `${n} new`,
  lang: 'en',
};

/** Icon tile per type: [built-in icon name, tint classes]. */
const TYPES: Record<NotificationCenterItemType | 'default', [keyof typeof ICONS, string]> = {
  info: ['Info', 'bg-info/10 text-cyan-700 dark:bg-info/15 dark:text-info'],
  success: ['CircleCheck', 'bg-success/10 text-success-strong dark:bg-success/15 dark:text-success-light'],
  warning: ['CircleAlert', 'bg-warning/15 text-amber-700 dark:text-warning'],
  error: ['CircleX', 'bg-danger/10 text-danger-strong dark:bg-danger/15 dark:text-danger-light'],
  default: ['Bell', 'bg-primary/10 text-primary-strong dark:bg-primary/15 dark:text-primary-light'],
};

const triggerButton =
  'relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-[1.15rem]';

/**
 * A bell with the unread count that opens a panel of notifications: All / Unread tabs, grouped by day,
 * mark one (by opening it) or all as read. Fits in AppHeader's children.
 *
 * @param {{key, title, description?, time, read?, type?: 'info'|'success'|'warning'|'error', icon?, avatar?: {name, src?}}[]} items
 * @param {(item) => void} onItemClick       an item was opened (it is marked read too)
 * @param {(keys: string[]) => void} onRead  items became read; without it the component keeps read state itself
 * @param {() => void} onReadAll             "Mark all as read"
 * @param {() => void} onViewAll             shows a "View all" footer link
 * @param {boolean} groupByDay               Today / Yesterday / Earlier this week / Older (default true)
 * @param {boolean} tabs                     All / Unread switch (default true)
 * @param {number} count                     badge number (default: unread items)
 * @param {string} placement                 default bottomRight
 * @param {boolean} open / onOpenChange
 * @param children                           own trigger instead of the bell
 * @param {object} locale                    texts and `lang` for relative times
 * @param {(item, { read, origin }) => React.ReactNode} itemRender   draw an item's content yourself; it stays
 *                                           inside the clickable row (origin is the built-in content)
 * @param {object} classNames / styles       class / style per part: root (the panel), trigger, badge, popup (the
 *                                           floating box), header, title, count, read-all, tabs, tab, list, group,
 *                                           group-title, item, item-icon, item-content, item-title,
 *                                           item-description, item-time, item-dot, empty, footer
 *                                           (data-slot="notification-center-<part>")
 * Defaults for every NotificationCenter can come from <ConfigProvider components={{ NotificationCenter: {...} }}>.
 */
export default function NotificationCenter(props: NotificationCenterProps) {
  const {
    items = [],
    onItemClick,
    onRead,
    onReadAll,
    onViewAll,
    groupByDay: grouped = true,
    tabs = true,
    count,
    maxHeight = '26rem',
    placement = 'bottomRight',
    open: openProp,
    onOpenChange,
    title,
    itemRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the panel (the root)
  } = useComponentProps('NotificationCenter', props);
  const slot = slots('notification-center', { className, style, classNames, styles });
  const locale = useComponentLocale('NotificationCenter', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const setOpen = (v: boolean) => {
    if (openProp === undefined) setInnerOpen(v);
    onOpenChange?.(v);
  };
  const [readKeys, setReadKeys] = useState(() => new Set<NotificationCenterKey>());
  const [tab, setTab] = useState<'all' | 'unread'>('all');
  const now = useNow(60000, open);

  const isRead = (it: NotificationCenterItem) => !!it.read || readKeys.has(it.key);
  const unread = items.filter((it) => !isRead(it));
  const badge = count ?? unread.length;
  const shown = tab === 'unread' ? unread : items;

  const markRead = (keys: NotificationCenterKey[]) => {
    if (!keys.length) return;
    if (onRead) onRead(keys);
    else setReadKeys((old) => new Set([...old, ...keys]));
  };
  const readAll = () => {
    markRead(unread.map((it) => it.key));
    onReadAll?.();
  };

  // part classes once per render, not per item
  const p = {
    item: slot.cls('item', 'relative flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.035] dark:hover:bg-white/5'),
    itemUnread: slot.cls('item', 'relative flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.035] dark:hover:bg-white/5 bg-primary/[0.04] dark:bg-primary/10'),
    itemSty: slot.sty('item'),
    avatar: slot.cls('item-icon', 'flex shrink-0'),
    iconSty: slot.sty('item-icon'),
    content: slot('item-content', 'min-w-0 flex-1'),
    titleRead: slot('item-title', 'block text-sm leading-5 text-ink/80 dark:text-ink-dark/80'),
    titleUnread: slot('item-title', 'block text-sm leading-5 font-semibold'),
    description: slot('item-description', 'mt-0.5 line-clamp-2 block text-xs leading-[1.125rem] text-ink/65 dark:text-ink-dark/65'),
    time: slot('item-time', 'mt-1 block text-xs text-ink/65 dark:text-ink-dark/65'),
    dot: slot('item-dot', 'mt-1.5 size-2 shrink-0 rounded-full bg-primary'),
    group: slot('group'),
    groupTitle: slot('group-title', 'sticky top-0 z-[1] border-b border-line bg-surface/95 px-4 py-1.5 text-[11px] font-medium tracking-wide text-ink/65 uppercase backdrop-blur dark:border-line-dark dark:bg-surface-dark/95 dark:text-ink-dark/65'),
  };

  const row = (it: NotificationCenterItem) => {
    const read = isRead(it);
    const [typeIcon, tint] = (it.type ? TYPES[it.type] : undefined) ?? TYPES.default;
    const TypeIcon = icons[typeIcon];
    const origin = (
      <>
        {it.avatar ? (
          <span data-slot="notification-center-item-icon" className={p.avatar} style={p.iconSty}>
            <Avatar src={it.avatar.src} variant="gradient" seed={it.avatar.name} size={32}>
              {initialsOf(it.avatar.name)}
            </Avatar>
          </span>
        ) : (
          <span data-slot="notification-center-item-icon" className={slot.cls('item-icon', cx('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4', tint))} style={p.iconSty}>
            {it.icon ?? <TypeIcon />}
          </span>
        )}
        <span {...p.content}>
          <span {...(read ? p.titleRead : p.titleUnread)}>{it.title}</span>
          {it.description && <span {...p.description}>{it.description}</span>}
          {it.time && (
            <span title={fullTime(it.time, locale.lang)} {...p.time}>
              {relativeTime(it.time, now, locale.lang)}
            </span>
          )}
        </span>
        {!read && <span aria-label={locale.unread} {...p.dot} />}
      </>
    );
    return (
      <li key={it.key}>
        <button
          type="button"
          data-slot="notification-center-item"
          data-read={read || undefined}
          onClick={() => {
            if (!read) markRead([it.key]);
            if (onItemClick) {
              setOpen(false);
              onItemClick(it);
            }
          }}
          className={read ? p.item : p.itemUnread}
          style={p.itemSty}
        >
          {itemRender ? itemRender(it, { read, origin }) : origin}
        </button>
      </li>
    );
  };

  const list = grouped
    ? groupByDay(shown, 'time', now).map((g) => (
        <li key={g.bucket} {...p.group}>
          <div {...p.groupTitle}>{locale[g.bucket]}</div>
          <ul className="divide-y divide-line dark:divide-line-dark">{g.items.map(row)}</ul>
        </li>
      ))
    : shown.map(row);

  const tabButton = (key: 'all' | 'unread', label: ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setTab(key)}
      {...slot(
        'tab',
        cx(
          'flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors',
          tab === key ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
        )
      )}
    >
      {label}
    </button>
  );

  const panel = (
    <div {...rest} {...slot('root', 'flex w-[22rem] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-lg bg-surface text-sm dark:bg-surface-dark')}>
      <div {...slot('header', 'flex items-center gap-2 border-b border-line px-4 py-3 dark:border-line-dark')}>
        <span {...slot('title', 'font-semibold')}>{title ?? locale.title}</span>
        {unread.length > 0 && (
          <span {...slot('count', 'rounded-full bg-primary/10 px-1.5 text-xs font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light')}>{locale.newCount(unread.length)}</span>
        )}
        <button
          type="button"
          onClick={readAll}
          disabled={!unread.length}
          {...slot(
            'read-all',
            'ml-auto flex cursor-pointer items-center gap-1 rounded px-1.5 py-1 text-xs text-primary transition-colors hover:bg-primary/10 disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:text-primary-light dark:disabled:text-ink-dark/30 [&_svg]:size-3.5'
          )}
        >
          <icons.CheckCheck />
          {locale.markAllRead}
        </button>
      </div>
      {tabs && (
        <div {...slot('tabs', 'border-b border-line px-4 py-2 dark:border-line-dark')}>
          <div role="tablist" className="inline-flex rounded-md bg-black/5 p-0.5 dark:bg-white/10">
            {tabButton('all', locale.all)}
            {tabButton(
              'unread',
              <>
                {locale.unread}
                {unread.length > 0 && <span className="text-ink/65 tabular-nums dark:text-ink-dark/65">{unread.length}</span>}
              </>
            )}
          </div>
        </div>
      )}
      {shown.length ? (
        <ul {...slot('list', 'overflow-y-auto overscroll-contain [scrollbar-width:thin]', { maxHeight })}>{list}</ul>
      ) : (
        <div {...slot('empty', 'flex flex-col items-center gap-2 px-4 py-10 text-center text-ink/65 dark:text-ink-dark/65')}>
          <span className="flex size-11 items-center justify-center rounded-lg bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65 [&_svg]:size-5">
            <icons.Inbox />
          </span>
          {tab === 'unread' ? locale.emptyUnread : locale.empty}
        </div>
      )}
      {onViewAll && (
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onViewAll();
          }}
          {...slot(
            'footer',
            'w-full cursor-pointer border-t border-line py-2.5 text-center text-sm font-medium text-primary transition-colors hover:bg-black/[0.035] dark:border-line-dark dark:text-primary-light dark:hover:bg-white/5'
          )}
        >
          {locale.viewAll}
        </button>
      )}
    </div>
  );

  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      open={open}
      onOpenChange={setOpen}
      arrow={false}
      role="dialog"
      zIndex={1030}
      popup={panel}
      panelAttrs={{ 'data-slot': 'notification-center-popup' }}
      panelClassName={slot.cls('popup', 'rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark')}
      panelStyle={slot.sty('popup')}
    >
      {children ?? (
        <button type="button" aria-label={`${locale.title}${badge ? ` (${badge})` : ''}`} aria-expanded={open} {...slot('trigger', triggerButton)}>
          <span {...slot('badge', 'inline-flex')}>
            <Badge count={badge} overflowCount={99}>
              <icons.Bell />
            </Badge>
          </span>
        </button>
      )}
    </FloatingTrigger>
  );
}
