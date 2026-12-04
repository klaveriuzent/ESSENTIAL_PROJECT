import { Check, Clock, MinusCircle, RotateCcw, X } from '../../lib/icons.jsx';
import { cx } from '../../lib/cx.js';
import Avatar, { initialsOf } from '../Avatar/Avatar.jsx';
import Tag from '../Tag/Tag.jsx';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { useIcons } from '../ConfigProvider/icons.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Clock, MinusCircle, RotateCcw, X };

const DEFAULT_LOCALE = { approved: 'Approved', rejected: 'Rejected', revision: 'Revision requested', pending: 'Waiting for approval', waiting: 'Not yet', skipped: 'Skipped' };

/** Per status: badge color + icon (built-in name) on the avatar, Tag color, and the default label. */
const STATUS = {
  approved: { badge: 'bg-success text-white', icon: 'Check', tag: 'success', label: 'Approved' },
  rejected: { badge: 'bg-danger text-white', icon: 'X', tag: 'error', label: 'Rejected' },
  revision: { badge: 'bg-warning text-ink', icon: 'RotateCcw', tag: 'warning', label: 'Revision requested' },
  pending: { badge: 'bg-primary text-white', icon: 'Clock', tag: 'processing', label: 'Waiting for approval' },
  waiting: { badge: null, icon: null, tag: 'default', label: 'Not yet' },
  skipped: { badge: 'bg-secondary text-white', icon: 'MinusCircle', tag: 'default', label: 'Skipped' },
};

/**
 * The chain of approvers of a document (supervisor -> manager -> director ...) with each one's
 * decision, time and note. (Combines Avatar, Tag and a timeline.)
 *
 * @param {{key?, title, approver: {name, avatar?, description?}, status?, time?, comment?}[]} items
 *        title:    the level, e.g. 'Department head'
 *        approver: who decides; avatar is an image URL (initials with a gradient otherwise)
 *        status:   'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped'.
 *                  Left out: levels before the first undecided one count as approved, that one as
 *                  pending, and the rest as waiting
 *        time:     when it was decided; comment: the approver's note
 * @param {'vertical'|'horizontal'} orientation
 * @param {object} locale   status labels: { approved, rejected, revision, pending, waiting, skipped }
 */
export default function ApprovalFlow({ items = [], orientation = 'vertical', locale: localeProp, className }) {
  const locale = useComponentLocale('ApprovalFlow', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  // fill in missing statuses: decided levels keep theirs, the first open one is pending
  let open = false;
  const list = items.map((item) => {
    let status = item.status;
    if (!status) {
      status = open ? 'waiting' : 'pending';
      open = true;
    } else if (['pending', 'rejected', 'revision'].includes(status)) {
      open = true;
    }
    return { ...item, status };
  });
  const label = (s) => locale?.[s] ?? STATUS[s]?.label ?? s;
  const done = (s) => s === 'approved' || s === 'skipped';

  const avatarOf = (item) => {
    const st = STATUS[item.status] ?? STATUS.waiting;
    const Icon = st.icon && icons[st.icon];
    const name = item.approver?.name ?? '';
    return (
      // self-start: in a row with a long note the wrapper must not stretch, or the badge slides down
      <span className="relative inline-flex shrink-0 self-start">
        <Avatar
          src={item.approver?.avatar}
          alt={name}
          variant="gradient"
          seed={name}
          className={cx(item.status === 'waiting' && 'opacity-45 grayscale')}
        >
          {initialsOf(name)}
        </Avatar>
        {Icon && (
          <span
            aria-hidden="true"
            className={cx(
              'absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full ring-2 ring-surface dark:ring-surface-dark',
              st.badge
            )}
          >
            <Icon className="size-2.5" strokeWidth={3} />
          </span>
        )}
      </span>
    );
  };

  const statusTag = (item) => (
    <Tag variant="dot" color={(STATUS[item.status] ?? STATUS.waiting).tag}>
      {label(item.status)}
    </Tag>
  );

  if (orientation === 'horizontal') {
    return (
      <ol className={cx('flex overflow-x-auto pb-1 text-sm text-ink [scrollbar-width:thin] dark:text-ink-dark', className)}>
        {list.map((item, i) => (
          <li key={item.key ?? i} className="relative min-w-40 flex-1 px-2 text-center">
            {i < list.length - 1 && (
              <span
                aria-hidden="true"
                className={cx('absolute top-4 h-0.5 rounded-full', done(item.status) ? 'bg-success' : 'bg-line dark:bg-line-dark')}
                style={{ left: 'calc(50% + 24px)', right: 'calc(-50% + 24px)' }}
              />
            )}
            <div className="flex justify-center">{avatarOf(item)}</div>
            <div className="mt-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65">{item.title}</div>
            <div className="truncate font-medium">{item.approver?.name}</div>
            <div className="mt-0.5">{statusTag(item)}</div>
            {item.time && <div className="text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">{item.time}</div>}
            {item.comment && (
              <div className="mx-auto mt-1 line-clamp-2 max-w-48 text-xs text-ink/65 italic dark:text-ink-dark/65" title={typeof item.comment === 'string' ? item.comment : undefined}>
                “{item.comment}”
              </div>
            )}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ol className={cx('text-sm text-ink dark:text-ink-dark', className)}>
      {list.map((item, i) => {
        const last = i === list.length - 1;
        return (
          <li key={item.key ?? i} className={cx('relative flex gap-3', !last && 'pb-5')}>
            {!last && (
              <span
                aria-hidden="true"
                className={cx('absolute top-10 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full', done(item.status) ? 'bg-success' : 'bg-line dark:bg-line-dark')}
              />
            )}
            {avatarOf(item)}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65">{item.title}</span>
                {item.time && <span className="text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">{item.time}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-x-2">
                <span className="font-medium">{item.approver?.name}</span>
                {item.approver?.description && <span className="text-ink/65 dark:text-ink-dark/65">· {item.approver.description}</span>}
                {statusTag(item)}
              </div>
              {item.comment && (
                <div className="mt-1.5 rounded-md bg-page px-3 py-2 text-ink/75 dark:bg-white/5 dark:text-ink-dark/75">{item.comment}</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
