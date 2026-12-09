import { useRef, useState } from 'react';
import { BellOff, MessagesSquare, Pin, Search } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { CONVERSATIONS_PARTS, conversationCountClass, conversationItemClass, conversationTimeClass, conversationTitleClass } from '@klaveriuzent/essential-ui-core/recipes/chat.js';
import { fullTime } from '@klaveriuzent/essential-ui-core/time.js';
import { countText, listTime, matchConversations, pinnedFirst } from '@klaveriuzent/essential-ui-core/Chat/chatUtils.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a Conversations list (classNames / styles keys; data-slot="conversations-<part>"). */
export type ConversationsPart = 'root' | 'header' | 'search' | 'list' | 'item' | 'avatar' | 'title' | 'description' | 'time' | 'count' | 'empty';

/** Key of a conversation. */
export type ConversationKey = string | number;

/** One conversation of the list. */
export interface ConversationItem {
  /** Unique key */
  key: ConversationKey;
  /** Name of the person, group or document */
  title: ReactNode;
  /** Line under the title, usually the last message */
  description?: ReactNode;
  /** Time of the last message; today shows the clock time, older days a day name or date */
  time?: DateInput;
  /** Avatar: an image address (any text), or your own element. @default initials of a text title */
  avatar?: ReactNode;
  /** Unread messages; shown as a counter and a bold title */
  unread?: number;
  /** Muted: a grey counter and a muted icon */
  muted?: boolean;
  /** Pinned: listed first, with a pin icon */
  pinned?: boolean;
  /** Online: a green dot on the avatar */
  online?: boolean;
  /** Cannot be picked */
  disabled?: boolean;
}

export interface ConversationsProps<T extends ConversationItem = ConversationItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children' | 'onChange'>,
    PartProps<ConversationsPart> {
  /** The conversations; pinned ones go first. @default [] */
  items?: T[];
  /** The open conversation (controlled) */
  activeKey?: ConversationKey;
  /** The conversation open at first */
  defaultActiveKey?: ConversationKey;
  /** A conversation was picked */
  onActiveChange?: (key: ConversationKey, item: T) => void;
  /** Search box that filters by title and description (text only). @default false */
  showSearch?: boolean;
  /** The search text changed (e.g. to search on a server as well) */
  onSearch?: (value: string) => void;
  /** Title above the list */
  title?: ReactNode;
  /** Buttons beside the title, e.g. a "new chat" button */
  extra?: ReactNode;
  /** Texts and lang for times */
  locale?: ComponentLocaleProp<'Conversations'>;
  /** Own content of a row; the row stays a button that opens the conversation */
  itemRender?: (item: T, info: { active: boolean }) => ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { BellOff, MessagesSquare, Pin, Search };

const DEFAULT_LOCALE = {
  search: 'Search conversations',
  empty: 'No conversations yet',
  noMatch: 'No conversations found',
  unread: (n: number) => (n === 1 ? '1 unread message' : `${n} unread messages`),
  pinned: 'Pinned',
  muted: 'Muted',
  online: 'Online',
  today: 'Today',
  yesterday: 'Yesterday',
  lang: 'en',
};

/**
 * A list of conversations beside a Chat: avatar, name, last message, time, unread counter, pinned and
 * muted marks, online dot, and an optional search box. Arrow keys move between rows.
 *
 * @param {{key, title, description?, time?, avatar?, unread?, muted?, pinned?, online?, disabled?}[]} items
 * @param activeKey / defaultActiveKey / {(key, item) => void} onActiveChange
 * @param {boolean} showSearch                  filter by title and description
 * @param {(value) => void} onSearch            the search text changed
 * @param title / extra                         header above the list
 * @param {(item, { active }) => ReactNode} itemRender   own row content
 * @param {object} classNames / styles          class / style per part: root, header, search, list, item, avatar,
 *   title, description, time, count, empty (data-slot="conversations-<part>")
 * Defaults for every Conversations can come from <ConfigProvider components={{ Conversations: {...} }}>.
 */
export default function Conversations<T extends ConversationItem = ConversationItem>(props: ConversationsProps<T>) {
  const {
    items = [],
    activeKey: activeProp,
    defaultActiveKey,
    onActiveChange,
    showSearch = false,
    onSearch,
    title,
    extra,
    locale: localeProp,
    itemRender,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Conversations', props);
  const slot = slots('conversations', { className, style, classNames, styles });
  const icons = useIcons(ICONS);
  const locale = useComponentLocale('Conversations', DEFAULT_LOCALE, localeProp);
  const now = useNow(60000);
  const [innerActive, setInnerActive] = useState(defaultActiveKey);
  const active = activeProp !== undefined ? activeProp : innerActive;
  const [query, setQuery] = useState('');
  const listRef = useRef<HTMLUListElement>(null);

  const shown = pinnedFirst(showSearch ? matchConversations(items, query) : items);

  const pick = (it: T) => {
    if (it.disabled) return;
    if (activeProp === undefined) setInnerActive(it.key);
    onActiveChange?.(it.key, it);
  };

  // arrow keys, Home and End move between the rows
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const rows = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-row]:not(:disabled)') ?? [])];
    if (!rows.length) return;
    e.preventDefault();
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
    rows[next]?.focus();
  };

  const avatarClass = slot.cls('avatar', CONVERSATIONS_PARTS.avatar);
  const avatarStyle = slot.sty('avatar');
  const descProps = slot('description', CONVERSATIONS_PARTS.description);

  const face = (it: T) => {
    const text = typeof it.title === 'string' ? it.title : String(it.key);
    // a text avatar is an image address; anything else is your own element
    const img = typeof it.avatar === 'string' && it.avatar ? it.avatar : undefined;
    const own = it.avatar != null && typeof it.avatar !== 'string' ? it.avatar : null;
    return (
      <span className={CONVERSATIONS_PARTS.face}>
        {own ?? (
          <Avatar src={img} variant="gradient" seed={text} size={40} className={avatarClass} style={avatarStyle} data-slot="conversations-avatar">
            {initialsOf(text)}
          </Avatar>
        )}
        {it.online && <span title={locale.online} className={CONVERSATIONS_PARTS.online} />}
      </span>
    );
  };

  const row = (it: T) => {
    const on = active != null && String(it.key) === String(active);
    const count = countText(it.unread);
    const content = itemRender ? (
      itemRender(it, { active: on })
    ) : (
      <>
        {face(it)}
        <span className={CONVERSATIONS_PARTS.body}>
          <span className={CONVERSATIONS_PARTS.line}>
            <span {...slot('title', conversationTitleClass(!!count))}>{it.title}</span>
            {it.time != null && (
              <time
                title={fullTime(it.time, locale.lang)}
                {...slot('time', conversationTimeClass(!!count && !it.muted))}
              >
                {listTime(it.time, now, locale.lang, locale)}
              </time>
            )}
          </span>
          <span className={CONVERSATIONS_PARTS.line2}>
            <span {...descProps}>{it.description}</span>
            <span className={CONVERSATIONS_PARTS.marks}>
              {it.muted && <icons.BellOff aria-label={locale.muted} />}
              {it.pinned && <icons.Pin aria-label={locale.pinned} />}
              {count && (
                <span {...slot('count', conversationCountClass(!!it.muted))}>
                  <span aria-hidden="true">{count}</span>
                  <span className="sr-only">{locale.unread(it.unread ?? 0)}</span>
                </span>
              )}
            </span>
          </span>
        </span>
      </>
    );
    return (
      <li key={it.key}>
        <button
          type="button"
          data-row=""
          aria-current={on ? 'true' : undefined}
          disabled={it.disabled}
          onClick={() => pick(it)}
          {...slot('item', conversationItemClass(on))}
        >
          {content}
        </button>
      </li>
    );
  };

  return (
    <div {...rest} {...slot('root', CONVERSATIONS_PARTS.root)}>
      {(title != null || extra != null) && (
        <div {...slot('header', CONVERSATIONS_PARTS.header)}>
          <div className={CONVERSATIONS_PARTS.headerTitle}>{title}</div>
          {extra}
        </div>
      )}
      {showSearch && (
        <div {...slot('search', CONVERSATIONS_PARTS.search)}>
          <icons.Search className={CONVERSATIONS_PARTS.searchIcon} />
          <input
            type="search"
            value={query}
            placeholder={locale.search}
            aria-label={locale.search}
            onChange={(e) => {
              setQuery(e.target.value);
              onSearch?.(e.target.value);
            }}
            className={CONVERSATIONS_PARTS.searchInput}
          />
        </div>
      )}
      {shown.length ? (
        <ul ref={listRef} onKeyDown={onKeyDown} {...slot('list', CONVERSATIONS_PARTS.list)}>
          {shown.map(row)}
        </ul>
      ) : (
        <div {...slot('empty', CONVERSATIONS_PARTS.empty)}>
          <icons.MessagesSquare />
          {items.length ? locale.noMatch : locale.empty}
        </div>
      )}
    </div>
  );
}
