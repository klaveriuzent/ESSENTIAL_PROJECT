import { useState } from 'react';
import { Bell, CheckCheck, CircleAlert, CircleCheck, CircleX, Inbox, Info } from '../../lib/icons.jsx';
import { cx } from '../../lib/cx.js';
import { fullTime, groupByDay, relativeTime } from '../../lib/time.js';
import { useNow } from '../../lib/useNow.js';
import Avatar, { initialsOf } from '../Avatar/Avatar.jsx';
import Badge from '../Badge/Badge.jsx';
import { FloatingTrigger } from '../Popover/Popover.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { useIcons } from '../ConfigProvider/icons.js';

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
  newCount: (n) => `${n} new`,
  lang: 'en',
};

/** Icon tile per type: [built-in icon name, tint classes]. */
const TYPES = {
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
 */
export default function NotificationCenter({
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
  locale: localeProp,
  className,
  children,
}) {
  const locale = useComponentLocale('NotificationCenter', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const [innerOpen, setInnerOpen] = useState(false);
  const open = openProp ?? innerOpen;
  const setOpen = (v) => {
    if (openProp === undefined) setInnerOpen(v);
    onOpenChange?.(v);
  };
  const [readKeys, setReadKeys] = useState(() => new Set());
  const [tab, setTab] = useState('all');
  const now = useNow(60000, open);

  const isRead = (it) => !!it.read || readKeys.has(it.key);
  const unread = items.filter((it) => !isRead(it));
  const badge = count ?? unread.length;
  const shown = tab === 'unread' ? unread : items;

  const markRead = (keys) => {
    if (!keys.length) return;
    if (onRead) onRead(keys);
    else setReadKeys((old) => new Set([...old, ...keys]));
  };
  const readAll = () => {
    markRead(unread.map((it) => it.key));
    onReadAll?.();
  };

  const row = (it) => {
    const read = isRead(it);
    const [typeIcon, tint] = TYPES[it.type] ?? TYPES.default;
    const TypeIcon = icons[typeIcon];
    return (
      <li key={it.key}>
        <button
          type="button"
          onClick={() => {
            if (!read) markRead([it.key]);
            if (onItemClick) {
              setOpen(false);
              onItemClick(it);
            }
          }}
          className={cx(
            'relative flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.035] dark:hover:bg-white/5',
            !read && 'bg-primary/[0.04] dark:bg-primary/10'
          )}
        >
          {it.avatar ? (
            <Avatar src={it.avatar.src} variant="gradient" seed={it.avatar.name} size={32} className="shrink-0">
              {initialsOf(it.avatar.name)}
            </Avatar>
          ) : (
            <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4', tint)}>{it.icon ?? <TypeIcon />}</span>
          )}
          <span className="min-w-0 flex-1">
            <span className={cx('block text-sm leading-5', read ? 'text-ink/80 dark:text-ink-dark/80' : 'font-semibold')}>{it.title}</span>
            {it.description && <span className="mt-0.5 line-clamp-2 block text-xs leading-[1.125rem] text-ink/65 dark:text-ink-dark/65">{it.description}</span>}
            {it.time && (
              <span title={fullTime(it.time, locale.lang)} className="mt-1 block text-xs text-ink/65 dark:text-ink-dark/65">
                {relativeTime(it.time, now, locale.lang)}
              </span>
            )}
          </span>
          {!read && <span aria-label={locale.unread} className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
        </button>
      </li>
    );
  };

  const list = grouped
    ? groupByDay(shown, 'time', now).map((g) => (
        <li key={g.bucket}>
          <div className="sticky top-0 z-[1] border-b border-line bg-surface/95 px-4 py-1.5 text-[11px] font-medium tracking-wide text-ink/65 uppercase backdrop-blur dark:border-line-dark dark:bg-surface-dark/95 dark:text-ink-dark/65">
            {locale[g.bucket]}
          </div>
          <ul className="divide-y divide-line dark:divide-line-dark">{g.items.map(row)}</ul>
        </li>
      ))
    : shown.map(row);

  const tabButton = (key, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === key}
      onClick={() => setTab(key)}
      className={cx(
        'flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors',
        tab === key ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
      )}
    >
      {label}
    </button>
  );

  const panel = (
    <div className={cx('flex w-[22rem] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-lg bg-surface text-sm dark:bg-surface-dark', className)}>
      <div className="flex items-center gap-2 border-b border-line px-4 py-3 dark:border-line-dark">
        <span className="font-semibold">{title ?? locale.title}</span>
        {unread.length > 0 && <span className="rounded-full bg-primary/10 px-1.5 text-xs font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light">{locale.newCount(unread.length)}</span>}
        <button
          type="button"
          onClick={readAll}
          disabled={!unread.length}
          className="ml-auto flex cursor-pointer items-center gap-1 rounded px-1.5 py-1 text-xs text-primary transition-colors hover:bg-primary/10 disabled:cursor-default disabled:text-ink/30 disabled:hover:bg-transparent dark:text-primary-light dark:disabled:text-ink-dark/30 [&_svg]:size-3.5"
        >
          <icons.CheckCheck />
          {locale.markAllRead}
        </button>
      </div>
      {tabs && (
        <div className="border-b border-line px-4 py-2 dark:border-line-dark">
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
        <ul className="overflow-y-auto overscroll-contain [scrollbar-width:thin]" style={{ maxHeight }}>
          {list}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-ink/65 dark:text-ink-dark/65">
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
          className="w-full cursor-pointer border-t border-line py-2.5 text-center text-sm font-medium text-primary transition-colors hover:bg-black/[0.035] dark:border-line-dark dark:text-primary-light dark:hover:bg-white/5"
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
      panelClassName="rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
    >
      {children ?? (
        <button type="button" aria-label={`${locale.title}${badge ? ` (${badge})` : ''}`} aria-expanded={open} className={triggerButton}>
          <Badge count={badge} overflowCount={99}>
            <icons.Bell />
          </Badge>
        </button>
      )}
    </FloatingTrigger>
  );
}
