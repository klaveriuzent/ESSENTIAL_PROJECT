import { useLayoutEffect, useRef, useState } from 'react';
import { MessageSquare, Paperclip, Reply, Send } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { fullTime, relativeTime } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Button from '../Button/Button.tsx';
import { insertMention, matchNames, mentionQuery, mentionsIn, parseMentions } from '@klaveriuzent/essential-ui-core/CommentThread/mentions.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a CommentThread (classNames / styles keys; data-slot="comment-thread-<part>"). */
export type CommentThreadPart =
  | 'root'
  | 'filter'
  | 'list'
  | 'comment'
  | 'avatar'
  | 'author'
  | 'time'
  | 'body'
  | 'attachment'
  | 'actions'
  | 'replies'
  | 'activity'
  | 'editor'
  | 'empty';

/** A person: a name, or { name, src } with an avatar image. */
export type CommentPerson = string | { name: string; src?: string };

/** A file on a comment. */
export interface CommentAttachment {
  /** File name */
  name: string;
  /** Link to open the file */
  url?: string;
  /** Size text, e.g. '1.2 MB' */
  size?: ReactNode;
}

/** One entry of the stream: a comment, or an activity line. */
export interface CommentThreadItem {
  /** Unique key */
  key: string | number;
  /** 'activity' = one compact line with an icon. @default 'comment' */
  type?: 'comment' | 'activity';
  /** A name or { name, src } */
  author?: CommentPerson;
  /** The text (@mentions are highlighted) or your own content */
  content?: ReactNode;
  /** When it was written */
  time?: DateInput;
  /** Files */
  attachments?: CommentAttachment[];
  /** One level of replies */
  replies?: this[];
  /** Icon of an activity line */
  icon?: ReactNode;
  /** Theme color of an activity line's dot: primary, success, warning, danger, info */
  color?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default' | (string & {});
}

/** What onSubmit gets besides the text. */
export interface CommentSubmitInfo {
  /** Names @mentioned in the text */
  mentions: string[];
  /** Key of the comment this replies to */
  replyTo?: string | number;
}

export interface CommentThreadProps<T extends CommentThreadItem = CommentThreadItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit' | 'className' | 'style' | 'children'>,
    PartProps<CommentThreadPart> {
  /** The stream. author is a name or { name, src }. type 'activity' = one compact line with icon and color (a theme color). replies = one level of replies. @default [] */
  items?: T[];
  /** Shows the composer; a rejected Promise keeps the text */
  onSubmit?: (text: string, info: CommentSubmitInfo) => void | Promise<unknown>;
  /** People who can be @mentioned (existing authors are added too). @default [] */
  users?: CommentPerson[];
  /** Avatar beside the composer */
  currentUser?: CommentPerson;
  /** oldest = oldest on top, composer below; newest = newest on top, composer above. @default 'oldest' */
  order?: 'oldest' | 'newest';
  /** All / Comments / Activity filter. @default when both are present */
  showFilter?: boolean;
  /** Reply button on comments. @default true */
  allowReply?: boolean;
  /** Empty text of the composer */
  placeholder?: string;
  /** Texts and lang for relative times ("2 jam yang lalu" with lang: 'id'). @default { lang: 'en', ... } */
  locale?: ComponentLocaleProp<'CommentThread'>;
  /** Own content of a comment (name, time, text, files); the avatar, Reply button and replies stay */
  commentRender?: { f(item: T, info: { depth: number }): ReactNode }['f'];
}

type CommentThreadTexts = ComponentLocale<'CommentThread'>;
type CommentFilter = 'all' | 'comments' | 'activity';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { MessageSquare, Paperclip, Reply, Send };

const DEFAULT_LOCALE = {
  placeholder: 'Write a comment… type @ to mention someone',
  replyPlaceholder: 'Write a reply…',
  send: 'Send',
  reply: 'Reply',
  cancel: 'Cancel',
  replies: (n) => (n === 1 ? '1 reply' : `${n} replies`),
  all: 'All',
  comments: 'Comments',
  activity: 'Activity',
  hint: 'Ctrl + Enter to send',
  empty: 'No comments yet. Start the conversation.',
  lang: 'en',
} satisfies CommentThreadTexts;

/** Activity dot colors: [background, icon color]. */
const DOT: Record<string, string> = {
  primary: 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light',
  success: 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light',
  warning: 'bg-warning/15 text-amber-700 dark:text-warning',
  danger: 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light',
  info: 'bg-info/10 text-cyan-700 dark:bg-info/20 dark:text-info',
  default: 'bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65',
};

const nameOf = (person: CommentPerson | null | undefined): string => (typeof person === 'string' ? person : (person?.name ?? ''));
const srcOf = (person: CommentPerson | null | undefined): string | undefined => (typeof person === 'string' ? undefined : person?.src);

const FACE = 'relative z-[1] shrink-0 ring-4 ring-surface dark:ring-surface-dark';

interface FaceProps {
  person: CommentPerson | undefined;
  size?: number;
  className?: string;
  style?: CSSProperties;
  slot?: string;
}

function Face({ person, size = 32, className = FACE, style, slot }: FaceProps) {
  const name = nameOf(person);
  return (
    <Avatar src={srcOf(person)} variant="gradient" seed={name} size={size} className={className} style={style} data-slot={slot}>
      {initialsOf(name)}
    </Avatar>
  );
}

/** Text with @mentions highlighted; other content is shown as is. */
function Content({ content, names }: { content: ReactNode; names: string[] }) {
  if (typeof content !== 'string') return content;
  return parseMentions(content, names).map((seg, i) =>
    seg.mention ? (
      <span key={i} className="rounded bg-primary/10 px-0.5 font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light">
        @{seg.mention}
      </span>
    ) : (
      seg.text
    )
  );
}

/** Text box with @mention suggestions, Ctrl+Enter to send; onSubmit may return a Promise. */
interface ComposerProps {
  user?: CommentPerson;
  names: string[];
  placeholder: string;
  initial?: string;
  autoFocus?: boolean;
  onSubmit: (text: string, mentions: string[]) => void | Promise<unknown>;
  onCancel?: () => void;
  locale: CommentThreadTexts;
  compact?: boolean;
}

function Composer({ user, names, placeholder, initial = '', autoFocus, onSubmit, onCancel, locale, compact }: ComposerProps) {
  const { Send } = useIcons(ICONS);
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null); // { start, query }
  const [pick, setPick] = useState(0);
  const ref = useRef<HTMLTextAreaElement>(null);
  const suggestions = query ? matchNames(names, query.query) : [];

  // grow with the text
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [text]);

  useLayoutEffect(() => {
    if (!autoFocus || !ref.current) return;
    ref.current.focus();
    ref.current.setSelectionRange(initial.length, initial.length);
  }, [autoFocus]); // eslint-disable-line react-hooks/exhaustive-deps

  const track = (value: string, caret: number) => {
    const q = mentionQuery(value, caret);
    setQuery(q);
    setPick(0);
  };

  const choose = (name: string) => {
    const el = ref.current;
    if (!el || !query) return; // suggestions (and so a choice) exist only while a query is open
    const next = insertMention(text, query, name, el.selectionStart);
    setText(next.text);
    setQuery(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(next.caret, next.caret);
    });
  };

  const submit = async () => {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      await onSubmit(value, mentionsIn(value, names));
      setText('');
      setQuery(null);
    } catch {
      // keep the text so it can be sent again
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (suggestions.length) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setPick((p) => (p + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        choose(suggestions[pick]);
        return;
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        setQuery(null);
        return;
      }
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape' && onCancel) onCancel();
  };

  return (
    <div className="flex gap-3">
      {user && <Face person={user} size={compact ? 24 : 32} />}
      <div className="relative min-w-0 flex-1">
        <div className="rounded-lg border border-line bg-surface transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 dark:border-line-dark dark:bg-surface-dark">
          <textarea
            ref={ref}
            rows={compact ? 1 : 2}
            value={text}
            placeholder={placeholder}
            aria-label={placeholder}
            aria-autocomplete="list"
            aria-expanded={suggestions.length > 0}
            onChange={(e) => {
              setText(e.target.value);
              track(e.target.value, e.target.selectionStart);
            }}
            onClick={(e) => track(e.currentTarget.value, e.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            onBlur={() => setTimeout(() => setQuery(null), 120)}
            className="block w-full resize-none bg-transparent px-3 pt-2 text-sm leading-5 outline-none placeholder:text-ink/65 dark:placeholder:text-ink-dark/65"
          />
          <div className="flex items-center justify-end gap-2 px-2 pb-2">
            <span className="mr-auto hidden pl-1 text-xs text-ink/65 sm:inline dark:text-ink-dark/65">{locale.hint}</span>
            {onCancel && (
              <Button size="small" type="text" onClick={onCancel}>
                {locale.cancel}
              </Button>
            )}
            <Button size="small" type="primary" icon={<Send />} loading={busy} disabled={!text.trim()} onClick={submit}>
              {locale.send}
            </Button>
          </div>
        </div>
        {suggestions.length > 0 && (
          <ul role="listbox" className="absolute top-full left-0 z-10 mt-1 w-64 max-w-full overflow-hidden rounded-md border border-line bg-surface py-1 shadow-lg dark:border-line-dark dark:bg-surface-dark">
            {suggestions.map((name, i) => (
              <li key={name} role="option" aria-selected={i === pick}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setPick(i)}
                  onClick={() => choose(name)}
                  className={cx('flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-sm', i === pick && 'bg-black/5 dark:bg-white/10')}
                >
                  <Avatar variant="gradient" seed={name} size={22}>
                    {initialsOf(name)}
                  </Avatar>
                  {name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * A discussion with its activity log on a record page: comments with @mentions, attachments and replies,
 * mixed with system activity ("Rina approved this request"), and a composer.
 *
 * @param {{key, type?: 'comment'|'activity', author, content, time, attachments?: {name, url?, size?}[], replies?: object[], icon?, color?}[]} items
 *   author: a name or { name, src }; activity items show as one compact line with an icon (color: a theme color)
 * @param {(text: string, info: {mentions: string[], replyTo?: string}) => void|Promise} onSubmit   shows the composer;
 *   a rejected Promise keeps the text
 * @param {(string|{name, src?})[]} users      people who can be @mentioned
 * @param {string|{name, src?}} currentUser    avatar beside the composer
 * @param {'oldest'|'newest'} order             oldest first with the composer below (default), or newest first with it on top
 * @param {boolean} showFilter                  All / Comments / Activity switch (default: when both kinds are present)
 * @param {boolean} allowReply                  default true
 * @param {object} locale                       texts and `lang` for relative times
 * @param {(item, { depth }) => ReactNode} commentRender   own content of a comment (name, time, text and files);
 *   the avatar, the Reply button and the replies stay around it
 * @param {object} classNames / styles          class / style per part: root, filter, list, comment, avatar, author,
 *   time, body, attachment, actions, replies, activity, editor, empty (parts carry data-slot="comment-thread-<part>")
 * Defaults for every CommentThread can come from <ConfigProvider components={{ CommentThread: {...} }}>.
 */
export default function CommentThread<T extends CommentThreadItem = CommentThreadItem>(props: CommentThreadProps<T>) {
  const {
    items = [],
    onSubmit,
    users = [],
    currentUser,
    order = 'oldest',
    showFilter,
    allowReply = true,
    placeholder,
    locale: localeProp,
    commentRender,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('CommentThread', props);
  const slot = slots('comment-thread', { className, style, classNames, styles });
  const { MessageSquare, Paperclip, Reply } = useIcons(ICONS);
  const locale = useComponentLocale('CommentThread', DEFAULT_LOCALE, localeProp);
  const now = useNow(60000);
  const [filter, setFilter] = useState<CommentFilter>('all');
  const [replyTo, setReplyTo] = useState<T['key'] | null>(null);
  const userNames = users.map(nameOf);
  const authorNames: string[] = [];
  const collect = (list: T[]) =>
    list.forEach((it) => {
      if (it.author) authorNames.push(nameOf(it.author));
      if (it.replies) collect(it.replies);
    });
  collect(items);
  const names = [...new Set([...userNames, ...authorNames])].filter(Boolean);

  const isActivity = (it: T) => it.type === 'activity';
  const hasBoth = items.some(isActivity) && items.some((it) => !isActivity(it));
  const filterOn = showFilter ?? hasBoth;
  let shown = items.filter((it) => filter === 'all' || (filter === 'activity') === isActivity(it));
  if (order === 'newest') shown = [...shown].reverse();

  // part props once per render, not per comment
  const timeProps = slot('time', 'text-xs text-ink/65 dark:text-ink-dark/65');
  const activityProps = slot('activity', 'flex items-center gap-3 py-1.5');
  const comment0 = slot('comment', 'flex gap-3 py-2');
  const comment1 = slot('comment', 'flex gap-3 pt-3');
  const faceClass = slot.cls('avatar', FACE);
  const faceStyle = slot.sty('avatar');
  const authorProps = slot('author', 'text-sm font-semibold');
  const bodyProps = slot('body', 'mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap text-ink/85 dark:text-ink-dark/85');
  const fileBase = 'flex max-w-60 items-center gap-1.5 rounded-md border border-line bg-page px-2 py-1 text-xs dark:border-line-dark dark:bg-page-dark';
  const fileProps = slot('attachment', fileBase);
  const fileLinkProps = slot('attachment', cx(fileBase, 'transition-colors hover:border-primary/50 hover:text-primary dark:hover:text-primary-light'));
  const actionsProps = slot(
    'actions',
    '-ml-1.5 mt-1 inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-3.5'
  );
  const repliesProps = slot('replies', 'mt-1 border-l-2 border-line pl-3 dark:border-line-dark');

  const time = (t: DateInput | undefined) =>
    t && (
      <time title={fullTime(t, locale.lang)} {...timeProps}>
        {relativeTime(t, now, locale.lang)}
      </time>
    );

  const activity = (it: T) => (
    <li key={it.key} {...activityProps}>
      <span className="flex w-8 shrink-0 justify-center">
        <span className={cx('relative z-[1] flex size-6 items-center justify-center rounded-full ring-4 ring-surface dark:ring-surface-dark [&_svg]:size-3.5', DOT[it.color ?? 'default'] ?? DOT.default)}>
          {it.icon ?? <span className="size-1.5 rounded-full bg-current" />}
        </span>
      </span>
      <p className="min-w-0 text-sm text-ink/65 dark:text-ink-dark/65">
        {it.author && <span className="font-medium text-ink dark:text-ink-dark">{nameOf(it.author)} </span>}
        <Content content={it.content} names={names} /> <span className="text-ink/65 dark:text-ink-dark/65">·</span> {time(it.time)}
      </p>
    </li>
  );

  const comment = (it: T, depth = 0): ReactNode => (
    <li key={it.key} {...(depth ? comment1 : comment0)}>
      <Face person={it.author} size={depth ? 24 : 32} className={faceClass} style={faceStyle} slot="comment-thread-avatar" />
      <div className="min-w-0 flex-1">
        {commentRender ? (
          commentRender(it, { depth })
        ) : (
          <>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span {...authorProps}>{nameOf(it.author)}</span>
          {time(it.time)}
        </div>
        <div {...bodyProps}>
          <Content content={it.content} names={names} />
        </div>
        {(it.attachments?.length ?? 0) > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {it.attachments?.map((f) => {
              const body = (
                <>
                  <Paperclip className="size-3.5 shrink-0 text-ink/65 dark:text-ink-dark/65" />
                  <span className="truncate">{f.name}</span>
                  {f.size && <span className="shrink-0 text-ink/65 dark:text-ink-dark/65">{f.size}</span>}
                </>
              );
              return f.url ? (
                <a key={f.name} href={f.url} target="_blank" rel="noreferrer" {...fileLinkProps}>
                  {body}
                </a>
              ) : (
                <span key={f.name} {...fileProps}>
                  {body}
                </span>
              );
            })}
          </div>
        )}
          </>
        )}
        {allowReply && onSubmit && depth === 0 && (
          <button
            type="button"
            onClick={() => setReplyTo(replyTo === it.key ? null : it.key)}
            {...actionsProps}
          >
            <Reply />
            {locale.reply}
            {(it.replies?.length ?? 0) > 0 && <span className="font-normal text-ink/65 dark:text-ink-dark/65">· {locale.replies(it.replies?.length ?? 0)}</span>}
          </button>
        )}
        {((it.replies?.length ?? 0) > 0 || replyTo === it.key) && (
          <ul {...repliesProps}>
            {it.replies?.map((r) => comment(r, depth + 1))}
            {replyTo === it.key && (
              <li className="pt-3">
                <Composer
                  user={currentUser}
                  names={names}
                  compact
                  autoFocus
                  initial={nameOf(it.author) && nameOf(it.author) !== nameOf(currentUser) ? `@${nameOf(it.author)} ` : ''}
                  placeholder={locale.replyPlaceholder}
                  locale={locale}
                  onCancel={() => setReplyTo(null)}
                  onSubmit={async (text, mentions) => {
                    await onSubmit?.(text, { mentions, replyTo: it.key });
                    setReplyTo(null);
                  }}
                />
              </li>
            )}
          </ul>
        )}
      </div>
    </li>
  );

  const composer = onSubmit && (
    <div {...slot('editor', order === 'newest' ? 'mb-4' : 'mt-4')}>
      <Composer user={currentUser} names={names} placeholder={placeholder ?? locale.placeholder} locale={locale} onSubmit={(text, mentions) => onSubmit(text, { mentions })} />
    </div>
  );

  const filterButton = (key: CommentFilter) => (
    <button
      key={key}
      type="button"
      role="tab"
      aria-selected={filter === key}
      onClick={() => setFilter(key)}
      className={cx(
        'cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors',
        filter === key ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
      )}
    >
      {locale[key]}
    </button>
  );

  return (
    <div {...rest} {...slot('root', 'text-ink dark:text-ink-dark')}>
      {filterOn && (
        <div role="tablist" {...slot('filter', 'mb-3 inline-flex rounded-md bg-black/5 p-0.5 dark:bg-white/10')}>
          {(['all', 'comments', 'activity'] as const).map((key) => filterButton(key))}
        </div>
      )}
      {order === 'newest' && composer}
      {shown.length ? (
        // one line runs behind the avatars and activity dots
        <ul {...slot('list', 'relative before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-px before:bg-line dark:before:bg-line-dark')}>
          {shown.map((it) => (isActivity(it) ? activity(it) : comment(it)))}
        </ul>
      ) : (
        <div {...slot('empty', 'flex items-center gap-2 py-4 text-sm text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>

          <MessageSquare />
          {locale.empty}
        </div>
      )}
      {order !== 'newest' && composer}
    </div>
  );
}
