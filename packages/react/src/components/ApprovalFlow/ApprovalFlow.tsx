import { Check, Clock, MinusCircle, RotateCcw, X } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Tag from '../Tag/Tag.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';

/** Parts of an ApprovalFlow (classNames / styles keys; data-slot="approval-flow-<part>"). */
export type ApprovalFlowPart = 'root' | 'step' | 'connector' | 'avatar' | 'badge' | 'title' | 'time' | 'name' | 'description' | 'status' | 'note';

/** The built-in decisions of a level. */
export type ApprovalStatus = 'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped';

/** Who decides at one level. */
export interface ApprovalApprover {
  /** Name; also the source of the initials and the avatar gradient */
  name: string;
  /** Image URL; without it: initials on a gradient */
  avatar?: string;
  /** Extra line after the name, e.g. the position */
  description?: ReactNode;
}

/** One level of the approval chain. */
export interface ApprovalItem {
  /** React key of the level; the index when left out */
  key?: Key;
  /** Level name, e.g. "Department head" */
  title?: ReactNode;
  /** Who decides; avatar = image URL (otherwise initials on a gradient) */
  approver?: ApprovalApprover;
  /** The decision (or an own status from statusMap). Left out: levels before the first undecided one count as approved, that one as pending, the rest as waiting */
  status?: ApprovalStatus | (string & {});
  /** When it was decided */
  time?: ReactNode;
  /** The approver's note */
  comment?: ReactNode;
}

/** A level as stepRender gets it: its status is always worked out. */
export type ApprovalStep<T extends ApprovalItem = ApprovalItem> = T & { status: string };

/** What stepRender gets besides the level. */
export interface ApprovalStepInfo {
  /** Place of the level, from 0 */
  index: number;
  /** The worked-out status */
  status: string;
  /** Label of the status */
  label: ReactNode;
  /** Tag color of the status */
  color: string;
  /** The last level */
  last: boolean;
  /** The built-in avatar (with its status badge), to reuse */
  avatar: ReactNode;
  /** The built-in status Tag, to reuse */
  statusTag: ReactNode;
}

/** Look of one status in statusMap. */
export interface ApprovalStatusConfig {
  /** Label of the status */
  label?: ReactNode;
  /** A Tag color or CSS color (also the avatar badge background) */
  color?: string;
  /** The icon on the avatar badge */
  icon?: ReactNode;
  /** The line after a level with this status turns green */
  done?: boolean;
}

export interface ApprovalFlowProps<T extends ApprovalItem = ApprovalItem>
  extends Omit<HTMLAttributes<HTMLOListElement>, 'className' | 'style' | 'children'>,
    PartProps<ApprovalFlowPart> {
  /** Approval levels. @default [] */
  items?: T[];
  /** Layout direction. @default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** Status labels */
  locale?: ComponentLocaleProp<'ApprovalFlow'>;
  /** Rename, recolor or change the icon of a status, or add your own. color: a Tag color or CSS color; icon: the icon on the avatar badge; done: the line after it turns green */
  statusMap?: Record<string, ApprovalStatusConfig>;
  /** Draw the content of one level yourself; statuses are still worked out and the connecting line stays. info holds the built-in avatar and statusTag to reuse */
  stepRender?: { render(step: ApprovalStep<T>, info: ApprovalStepInfo): ReactNode }['render'];
}

/** Look of a built-in status. */
interface StatusLook {
  badge: string | null;
  icon: keyof typeof ICONS | null;
  tag: string;
  label: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Clock, MinusCircle, RotateCcw, X };

const DEFAULT_LOCALE = { approved: 'Approved', rejected: 'Rejected', revision: 'Revision requested', pending: 'Waiting for approval', waiting: 'Not yet', skipped: 'Skipped' };

/** Per status: badge color + icon (built-in name) on the avatar, Tag color, and the default label. */
const STATUS: Record<ApprovalStatus, StatusLook> = {
  approved: { badge: 'bg-success text-white', icon: 'Check', tag: 'success', label: 'Approved' },
  rejected: { badge: 'bg-danger text-white', icon: 'X', tag: 'error', label: 'Rejected' },
  revision: { badge: 'bg-warning text-ink', icon: 'RotateCcw', tag: 'warning', label: 'Revision requested' },
  pending: { badge: 'bg-primary text-white', icon: 'Clock', tag: 'processing', label: 'Waiting for approval' },
  waiting: { badge: null, icon: null, tag: 'default', label: 'Not yet' },
  skipped: { badge: 'bg-secondary text-white', icon: 'MinusCircle', tag: 'default', label: 'Skipped' },
};
/** The built-in looks by status name (an own status has none). */
const STATUS_BY_NAME: Partial<Record<string, StatusLook>> = STATUS;
const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];

/**
 * The chain of approvers of a document (supervisor -> manager -> director ...) with each one's
 * decision, time and note. (Combines Avatar, Tag and a timeline.)
 *
 * @param {{key?, title, approver: {name, avatar?, description?}, status?, time?, comment?}[]} items
 *        title:    the level, e.g. 'Department head'
 *        approver: who decides; avatar is an image URL (initials with a gradient otherwise)
 *        status:   'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped' (or your own, see statusMap).
 *                  Left out: levels before the first undecided one count as approved, that one as
 *                  pending, and the rest as waiting
 *        time:     when it was decided; comment: the approver's note
 * @param {'vertical'|'horizontal'} orientation
 * @param {{ [status]: { label?, color?, icon?, done? } }} statusMap   rename / recolor statuses or add your own:
 *        color is a Tag color or CSS color, icon a node on the avatar badge, done: the line after it turns green
 * @param {(step, info) => ReactNode} stepRender   own content of a step; info: { index, status, label, color, last,
 *        avatar, statusTag } (avatar / statusTag are the built-in nodes, to reuse)
 * @param {object} locale   status labels: { approved, rejected, revision, pending, waiting, skipped }
 * @param {object} classNames / styles   class / style per part: root, step, connector, avatar, badge, title, time,
 *        name, description, status, note (parts carry data-slot="approval-flow-<part>")
 * Defaults for every ApprovalFlow can come from <ConfigProvider components={{ ApprovalFlow: {...} }}>.
 */
export default function ApprovalFlow<T extends ApprovalItem = ApprovalItem>(props: ApprovalFlowProps<T>) {
  const {
    items = [],
    orientation = 'vertical',
    statusMap,
    stepRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('ApprovalFlow', props);
  const slot = slots('approval-flow', { className, style, classNames, styles });
  const locale = useComponentLocale('ApprovalFlow', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const labels: Partial<Record<string, string>> = locale;
  // fill in missing statuses: decided levels keep theirs, the first open one is pending
  let open = false;
  const list = items.map((item): ApprovalStep<T> => {
    let status = item.status;
    if (!status) {
      status = open ? 'waiting' : 'pending';
      open = true;
    } else if (['pending', 'rejected', 'revision'].includes(status)) {
      open = true;
    }
    return { ...item, status };
  });
  const own = (s: string): ApprovalStatusConfig | undefined => statusMap?.[s];
  const label = (s: string): ReactNode => own(s)?.label ?? labels?.[s] ?? STATUS_BY_NAME[s]?.label ?? s;
  const tagColor = (s: string): string => own(s)?.color ?? (STATUS_BY_NAME[s] ?? STATUS.waiting).tag;
  const done = (s: string): boolean => own(s)?.done ?? (s === 'approved' || s === 'skipped');

  const avatarOf = (item: ApprovalStep<T>) => {
    const st = STATUS_BY_NAME[item.status] ?? STATUS.waiting;
    const custom = own(item.status);
    const Icon = st.icon && icons[st.icon];
    const iconNode = custom?.icon ?? (Icon ? <Icon className="size-2.5" strokeWidth={3} /> : null);
    // own color: theme name or CSS color as the badge background
    const badgeStyle: CSSProperties | undefined = custom?.color ? { background: THEME.includes(custom.color) ? `var(--color-${custom.color})` : custom.color, color: '#fff' } : undefined;
    const name = item.approver?.name ?? '';
    return (
      // self-start: in a row with a long note the wrapper must not stretch, or the badge slides down
      <span {...slot('avatar', 'relative inline-flex shrink-0 self-start')}>
        <Avatar
          src={item.approver?.avatar}
          alt={name}
          variant="gradient"
          seed={name}
          className={cx(item.status === 'waiting' && 'opacity-45 grayscale')}
        >
          {initialsOf(name)}
        </Avatar>
        {iconNode && (
          <span
            aria-hidden="true"
            {...slot(
              'badge',
              cx(
                'absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full ring-2 ring-surface dark:ring-surface-dark [&_svg]:size-2.5',
                !custom?.color && (st.badge ?? 'bg-secondary text-white')
              ),
              badgeStyle
            )}
          >
            {iconNode}
          </span>
        )}
      </span>
    );
  };

  const statusTag = (item: ApprovalStep<T>) => (
    <Tag variant="dot" color={tagColor(item.status)} className={slot.cls('status')} style={slot.sty('status')}>
      {label(item.status)}
    </Tag>
  );

  // only called when stepRender is given
  const ownStep = (item: ApprovalStep<T>, i: number) =>
    stepRender?.(item, {
      index: i,
      status: item.status,
      label: label(item.status),
      color: tagColor(item.status),
      last: i === list.length - 1,
      avatar: avatarOf(item),
      statusTag: statusTag(item),
    });

  if (orientation === 'horizontal') {
    return (
      <ol {...rest} {...slot('root', 'flex overflow-x-auto pb-1 text-sm text-ink [scrollbar-width:thin] dark:text-ink-dark')}>
        {list.map((item, i) => (
          <li key={item.key ?? i} {...slot('step', 'relative min-w-40 flex-1 px-2 text-center')}>
            {i < list.length - 1 && (
              <span
                aria-hidden="true"
                {...slot('connector', cx('absolute top-4 h-0.5 rounded-full', done(item.status) ? 'bg-success' : 'bg-line dark:bg-line-dark'), {
                  left: 'calc(50% + 24px)',
                  right: 'calc(-50% + 24px)',
                })}
              />
            )}
            {stepRender ? (
              ownStep(item, i)
            ) : (
              <>
                <div className="flex justify-center">{avatarOf(item)}</div>
                <div {...slot('title', 'mt-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65')}>{item.title}</div>
                <div {...slot('name', 'truncate font-medium')}>{item.approver?.name}</div>
                <div className="mt-0.5">{statusTag(item)}</div>
                {item.time && <div {...slot('time', 'text-xs text-ink/65 tabular-nums dark:text-ink-dark/65')}>{item.time}</div>}
                {item.comment && (
                  <div
                    {...slot('note', 'mx-auto mt-1 line-clamp-2 max-w-48 text-xs text-ink/65 italic dark:text-ink-dark/65')}
                    title={typeof item.comment === 'string' ? item.comment : undefined}
                  >
                    “{item.comment}”
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ol {...rest} {...slot('root', 'text-sm text-ink dark:text-ink-dark')}>
      {list.map((item, i) => {
        const last = i === list.length - 1;
        return (
          <li key={item.key ?? i} {...slot('step', cx('relative flex gap-3', !last && 'pb-5'))}>
            {!last && (
              <span
                aria-hidden="true"
                {...slot(
                  'connector',
                  cx('absolute top-10 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full', done(item.status) ? 'bg-success' : 'bg-line dark:bg-line-dark')
                )}
              />
            )}
            {stepRender ? (
              ownStep(item, i)
            ) : (
              <>
                {avatarOf(item)}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span {...slot('title', 'text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65')}>{item.title}</span>
                    {item.time && <span {...slot('time', 'text-xs text-ink/65 tabular-nums dark:text-ink-dark/65')}>{item.time}</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span {...slot('name', 'font-medium')}>{item.approver?.name}</span>
                    {item.approver?.description && <span {...slot('description', 'text-ink/65 dark:text-ink-dark/65')}>· {item.approver.description}</span>}
                    {statusTag(item)}
                  </div>
                  {item.comment && <div {...slot('note', 'mt-1.5 rounded-md bg-page px-3 py-2 text-ink/75 dark:bg-white/5 dark:text-ink-dark/75')}>{item.comment}</div>}
                </div>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
