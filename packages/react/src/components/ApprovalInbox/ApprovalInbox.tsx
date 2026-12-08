import { useMemo, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Check, Search, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Alert from '../Alert/Alert.tsx';
import Button from '../Button/Button.tsx';
import Checkbox from '../Checkbox/Checkbox.tsx';
import Empty from '../Empty/Empty.tsx';
import Input from '../Input/Input.tsx';
import ReasonModal from '../ReasonModal/ReasonModal.tsx';
import SlaBadge from '../SlaBadge/SlaBadge.tsx';
import Tabs from '../Tabs/Tabs.tsx';
import Tag from '../Tag/Tag.tsx';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { formatAmount } from '@klaveriuzent/essential-ui-core/BudgetMeter/amount.js';
import { countTabs, filterInbox, isUrgent, selectionState, toggleAll } from '@klaveriuzent/essential-ui-core/ApprovalInbox/inboxUtils.js';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { InboxTab } from '@klaveriuzent/essential-ui-core/ApprovalInbox/inboxUtils.js';

export type { InboxTab };

/** Parts of an ApprovalInbox (classNames / styles keys; data-slot="approval-inbox-<part>"). */
export type ApprovalInboxPart =
  | 'root'
  | 'delegation'
  | 'tabs'
  | 'count'
  | 'search'
  | 'toolbar'
  | 'list'
  | 'item'
  | 'item-check'
  | 'item-body'
  | 'item-title'
  | 'item-meta'
  | 'amount'
  | 'sla'
  | 'actions'
  | 'action'
  | 'empty';

/** One document waiting for approval. Other fields of your own pass through to callbacks. */
export interface ApprovalInboxItem {
  /** Unique key */
  key: string | number;
  /** Document number, e.g. PR-2024-0012 */
  number: string;
  /** Document type, shown before the number, e.g. PR */
  type?: string;
  /** Short description */
  title?: string;
  /** Who submitted it */
  requester?: string;
  /** Amount, formatted with formatter or the ConfigProvider number format */
  amount?: number | null;
  /** When it was submitted (start of the time-left badge) */
  submittedAt?: Date | number | string;
  /** Approval deadline; within 24 hours (or past) = urgent */
  deadline?: Date | number | string | null;
  /** Marked urgent */
  urgent?: boolean;
  /** Name of the person who delegated it to the user (shows in the Delegated tab) */
  delegatedFrom?: string;
}

/** The out-of-office banner. */
export interface ApprovalInboxDelegation {
  /** Who gets new approvals */
  to: string;
  /** Until when, as text */
  until?: string;
  /** Shows an "End delegation" button */
  onEnd?: () => void;
}

/** What itemRender gets besides the item. */
export interface ApprovalInboxItemActions {
  /** Approve this document */
  approve: () => void;
  /** Open the reject dialog for this document */
  reject: () => void;
  /** Same as a click on the row (onOpen) */
  open: () => void;
  /** Toggle the selection of this row */
  toggle: () => void;
  /** The row is selected */
  selected: boolean;
  /** The document is urgent */
  urgent: boolean;
  /** An approve / reject callback is running */
  busy: boolean;
  /** The formatted amount (undefined without an amount) */
  amount: string | undefined;
  /** The built-in selection checkbox, to reuse */
  checkbox: ReactNode;
  /** The built-in approve / reject buttons, to reuse */
  buttons: ReactNode;
}

/** The locale prop: list texts, plus sla (SlaBadge texts) and reasonModal (reject dialog texts). */
export type ApprovalInboxLocale = Omit<ComponentLocaleProp<'ApprovalInbox'>, 'sla' | 'reasonModal'> & {
  /** Texts of the time-left badges (SlaBadge locale) */
  sla?: ComponentLocaleProp<'SlaBadge'>;
  /** Texts inside the reject dialog (ReasonModal locale) */
  reasonModal?: ComponentLocaleProp<'ReasonModal'>;
};

export interface ApprovalInboxProps<T extends ApprovalInboxItem = ApprovalInboxItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>,
    PartProps<ApprovalInboxPart> {
  /** Documents. urgent or a deadline within 24 hours = urgent; delegatedFrom = delegated. @default [] */
  items?: T[];
  /** Approve one or more documents; may return a Promise (loading button) */
  onApprove?: { f(keys: Array<T['key']>): void | Promise<unknown> }['f'];
  /** Reject with the reason from the dialog */
  onReject?: { f(keys: Array<T['key']>, reason: string, detail: { reasons: string[]; note: string }): void | Promise<unknown> }['f'];
  /** Click or Enter on a row */
  onOpen?: { f(item: T): void }['f'];
  /** Quick reasons in the reject dialog. @default [] */
  rejectReasons?: string[];
  /** Shows the out-of-office banner with the delegate */
  delegation?: ApprovalInboxDelegation;
  /** Amount format */
  formatter?: { f(value: number, item: T): string }['f'];
  /** Search box. @default true */
  searchable?: boolean;
  /** First tab. @default 'all' */
  defaultTab?: InboxTab;
  /** The list scrolls inside this height */
  maxHeight?: number | string;
  /** List texts, plus sla (SlaBadge texts) and reasonModal (reject dialog texts) */
  locale?: ApprovalInboxLocale;
  /** Draw the content of one row yourself; selection, arrow keys and Enter keep working. actions holds approve / reject / open / toggle, the row state, the formatted amount, and the built-in checkbox and buttons to reuse */
  itemRender?: { f(item: T, actions: ApprovalInboxItemActions): ReactNode }['f'];
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Search, X };

const DEFAULT_LOCALE = {
  tabs: { all: 'All', urgent: 'Urgent', delegated: 'Delegated' },
  search: 'Search number, title, requester',
  selectAll: 'Select all',
  selected: (n) => `${n} selected`,
  clear: 'Clear',
  approve: 'Approve',
  reject: 'Reject',
  approveOne: (number) => `Approve ${number}`,
  rejectOne: (number) => `Reject ${number}`,
  rejectTitle: (n) => (n === 1 ? 'Reject this document?' : `Reject ${n} documents?`),
  rejectDescription: 'The requesters get your reason.',
  urgent: 'Urgent',
  from: (name) => `from ${name}`,
  by: (name) => `by ${name}`,
  empty: 'Nothing waiting for your approval',
  emptySearch: 'No documents match the search',
  delegationTitle: 'You are out of office',
  delegationText: (to, until) => `New approvals go to ${to}${until ? ` until ${until}` : ''}.`,
  endDelegation: 'End delegation',
  list: 'Documents waiting for approval',
  sla: undefined, // texts for the time-left badges (SlaBadge locale); undefined = SlaBadge's own
  reasonModal: undefined, // texts inside the reject dialog (ReasonModal locale)
} satisfies ComponentLocale<'ApprovalInbox'>;

const TAB_KEYS: InboxTab[] = ['all', 'urgent', 'delegated'];

/**
 * Documents waiting for the user's approval: tabs (all, urgent, delegated) with counts, search,
 * selection with bulk approve / reject (reject asks for a reason), the time left per document, and
 * a banner while the user has delegated approvals.
 *
 * Keyboard: arrow up / down move between rows, Space selects, Enter opens, Home / End jump.
 *
 * @param {{ key, number, type?, title?, requester?, amount?, submittedAt?, deadline?, urgent?, delegatedFrom? }[]} items
 * @param {(keys: string[]) => void|Promise} onApprove
 * @param {(keys: string[], reason: string, detail) => void|Promise} onReject
 * @param {(item) => void} onOpen                 click / Enter on a row
 * @param {string[]} rejectReasons                quick reasons in the reject dialog
 * @param {{ to, until?, onEnd? }} delegation      shows the out-of-office banner
 * @param {(value, item) => string} formatter     amount format
 * @param {boolean} searchable                    default true
 * @param {string} defaultTab                     'all' | 'urgent' | 'delegated'
 * @param {number|string} maxHeight               scroll the list inside this height
 * @param {object} locale                       incl. sla / reasonModal: texts passed to the time-left badges
 *                                               and to the reject dialog
 * @param {(item, actions) => ReactNode} itemRender   own content of a row; the row keeps selection and keyboard
 *        handling. actions: { approve(), reject(), open(), toggle(), selected, urgent, busy, amount (formatted),
 *        checkbox, buttons } (checkbox / buttons are the built-in nodes, to reuse)
 * @param {object} classNames / styles   class / style per part: root, delegation, tabs, count, search, toolbar, list,
 *        item, item-check, item-body, item-title, item-meta, amount, sla, actions, action, empty
 *        (parts carry data-slot="approval-inbox-<part>")
 * Defaults for every ApprovalInbox can come from <ConfigProvider components={{ ApprovalInbox: {...} }}>.
 */
export default function ApprovalInbox<T extends ApprovalInboxItem = ApprovalInboxItem>(props: ApprovalInboxProps<T>) {
  const {
  items = [],
  onApprove,
  onReject,
  onOpen,
  rejectReasons = [],
  delegation,
  formatter,
  searchable = true,
  defaultTab = 'all',
  maxHeight,
  itemRender,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('ApprovalInbox', props);
  const slot = slots('approval-inbox', { className, style, classNames, styles });
  const { Check, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('ApprovalInbox', DEFAULT_LOCALE, localeProp);
  const fmtLocale = useFormatLocale();
  const money = (v: number, item: T): string => (formatter ? formatter(v, item) : formatAmount(v, fmtLocale));
  type Key = T['key'];
  const [tab, setTab] = useState<InboxTab>(defaultTab);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Key[]>([]);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null); // 'approve' | 'reject' while a callback runs
  const [rejecting, setRejecting] = useState<Key[] | null>(null); // keys waiting for a reason
  const [focusKey, setFocusKey] = useState<Key | null>(null);
  const rowRefs = useRef<Partial<Record<string | number, HTMLLIElement | null>>>({});

  // urgency is judged against the time the inbox opened, so the list does not reshuffle while read
  const [now] = useState(() => Date.now());
  const counts = useMemo(() => countTabs(items, now), [items, now]);
  const visible = useMemo(() => filterInbox(items, { tab, query, now }), [items, tab, query, now]);
  const visibleKeys = visible.map((i) => i.key);
  const selState = selectionState(selected, visibleKeys);
  const chosen = selected.filter((k) => items.some((i) => i.key === k));

  const run = async (kind: 'approve' | 'reject', fn: () => Promise<void>) => {
    setBusy(kind);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };
  const approve = (keys: Key[]) =>
    run('approve', async () => {
      await onApprove?.(keys);
      setSelected((s) => s.filter((k) => !keys.includes(k)));
    });
  const confirmReject = async (reason: string, detail: { reasons: string[]; note: string }) => {
    const keys = rejecting ?? [];
    await run('reject', async () => {
      await onReject?.(keys, reason, detail);
      setSelected((s) => s.filter((k) => !keys.includes(k)));
    });
    setRejecting(null);
  };

  const toggle = (key: Key) => setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));
  const focusRow = (key: Key) => {
    setFocusKey(key);
    rowRefs.current[key]?.focus();
  };
  const onRowKey = (e: KeyboardEvent<HTMLLIElement>, item: T, index: number) => {
    if (e.target !== e.currentTarget) return; // keys inside the row's own buttons
    const go = (i: number) => {
      e.preventDefault();
      const k = visibleKeys[Math.max(0, Math.min(visibleKeys.length - 1, i))];
      if (k) focusRow(k);
    };
    if (e.key === 'ArrowDown') go(index + 1);
    else if (e.key === 'ArrowUp') go(index - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(visibleKeys.length - 1);
    else if (e.key === ' ') {
      e.preventDefault();
      toggle(item.key);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onOpen?.(item);
    }
  };
  // the roving tab stop: the focused row, else the first one
  const tabStop = focusKey !== null && visibleKeys.includes(focusKey) ? focusKey : visibleKeys[0];

  const iconButton =
    'flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40';

  const row = (item: T, index: number) => {
    const isSel = selected.includes(item.key);
    const urgent = isUrgent(item, now);
    const checkbox = (
      // the whole left cell toggles the selection
      <div {...slot('item-check', 'flex shrink-0')}>
        <Checkbox className="h-full px-3 sm:px-4" checked={isSel} onChange={() => toggle(item.key)} aria-label={item.number} tabIndex={-1} />
      </div>
    );
    const buttons = (
      <div {...slot('actions', 'flex shrink-0 items-center gap-1 pr-3 sm:pr-4')}>
        <Tooltip title={locale.approveOne(item.number)}>
          <button
            type="button"
            tabIndex={-1}
            aria-label={locale.approveOne(item.number)}
            disabled={!!busy}
            onClick={() => approve([item.key])}
            {...slot('action', cx(iconButton, 'text-success hover:bg-success/10 dark:text-success-light'))}
          >
            <Check className="size-4" />
          </button>
        </Tooltip>
        <Tooltip title={locale.rejectOne(item.number)}>
          <button
            type="button"
            tabIndex={-1}
            aria-label={locale.rejectOne(item.number)}
            disabled={!!busy}
            onClick={() => setRejecting([item.key])}
            {...slot('action', cx(iconButton, 'text-danger hover:bg-danger/10 dark:text-danger-light'))}
          >
            <X className="size-4" />
          </button>
        </Tooltip>
      </div>
    );
    return (
      <li
        key={item.key}
        ref={(el) => {
          rowRefs.current[item.key] = el;
        }}
        tabIndex={item.key === tabStop ? 0 : -1}
        aria-selected={isSel}
        aria-label={[item.type, item.number, item.title].filter(Boolean).join(' ')}
        onKeyDown={(e) => onRowKey(e, item, index)}
        onFocus={(e) => e.target === e.currentTarget && setFocusKey(item.key)}
        {...slot(
          'item',
          cx(
            'group/row flex items-stretch border-b border-line outline-none last:border-b-0 focus-visible:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset dark:border-line-dark',
            isSel ? 'bg-primary/[0.06]' : 'hover:bg-black/[0.025] dark:hover:bg-white/[0.04]'
          )
        )}
      >
        {itemRender ? (
          itemRender(item, {
            approve: () => approve([item.key]),
            reject: () => setRejecting([item.key]),
            open: () => onOpen?.(item),
            toggle: () => toggle(item.key),
            selected: isSel,
            urgent,
            busy: !!busy,
            amount: item.amount != null ? money(item.amount, item) : undefined,
            checkbox,
            buttons,
          })
        ) : (
          <>
            {checkbox}
            <div role="button" tabIndex={-1} onClick={() => onOpen?.(item)} {...slot('item-body', 'flex min-w-0 flex-1 cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 py-3 pr-2')}>
              <div className="min-w-0 flex-1 basis-56">
                <div {...slot('item-title', 'flex flex-wrap items-center gap-x-2 gap-y-0.5')}>
                  {item.type && <span className="text-xs font-medium text-ink/65 uppercase dark:text-ink-dark/65">{item.type}</span>}
                  <span className="font-medium">{item.number}</span>
                  {urgent && <Tag color="error">{locale.urgent}</Tag>}
                  {item.delegatedFrom && <Tag color="processing">{locale.from(item.delegatedFrom)}</Tag>}
                </div>
                <div {...slot('item-meta', 'truncate text-sm text-ink/70 dark:text-ink-dark/70')}>
                  {item.title}
                  {item.requester && <span className="text-ink/65 dark:text-ink-dark/65"> · {locale.by(item.requester)}</span>}
                </div>
              </div>
              {item.amount != null && <div {...slot('amount', 'font-medium whitespace-nowrap tabular-nums')}>{money(item.amount, item)}</div>}
              {item.deadline && (
                <div {...slot('sla', 'w-32 shrink-0')}>
                  <SlaBadge deadline={item.deadline} start={item.submittedAt} variant="text" locale={locale.sla} />
                </div>
              )}
            </div>
            {buttons}
          </>
        )}
      </li>
    );
  };

  const list = (
    <div className="overflow-hidden rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
      <div {...slot('toolbar', 'flex min-h-12 flex-wrap items-center gap-3 border-b border-line bg-page px-3 py-2 sm:px-4 dark:border-line-dark dark:bg-page-dark')}>
        <Checkbox
          checked={selState === 'all'}
          indeterminate={selState === 'some'}
          disabled={!visible.length}
          onChange={() => setSelected((s) => toggleAll(s, visibleKeys))}
          aria-label={locale.selectAll}
        />
        {chosen.length > 0 ? (
          <>
            <span className="text-sm font-medium" aria-live="polite">
              {locale.selected(chosen.length)}
            </span>
            <Button size="small" type="primary" icon={<Check />} loading={busy === 'approve'} disabled={!!busy} onClick={() => approve(chosen)}>
              {locale.approve}
            </Button>
            <Button size="small" danger icon={<X />} disabled={!!busy} onClick={() => setRejecting(chosen)}>
              {locale.reject}
            </Button>
            <Button size="small" type="text" onClick={() => setSelected([])}>
              {locale.clear}
            </Button>
          </>
        ) : (
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">{locale.selectAll}</span>
        )}
      </div>
      {visible.length ? (
        <ul aria-label={locale.list} {...slot('list', 'overflow-y-auto', maxHeight ? { maxHeight } : undefined)}>
          {visible.map(row)}
        </ul>
      ) : (
        <div {...slot('empty', 'py-10')}>
          <Empty description={query ? locale.emptySearch : locale.empty} />
        </div>
      )}
    </div>
  );

  const tabItems = TAB_KEYS.map((key) => ({
    key,
    label: (
      <span className="inline-flex items-center gap-1.5">
        {locale.tabs[key]}
        <span {...slot('count', 'rounded-full bg-black/[0.07] px-1.5 text-xs text-ink/75 tabular-nums dark:bg-white/12 dark:text-ink-dark/75')}>{counts[key]}</span>
      </span>
    ),
    children: key === tab ? list : null,
  }));

  const rejectingItems = rejecting ? items.filter((i) => rejecting.includes(i.key)) : [];

  return (
    <div {...rest} {...slot('root', 'grid grid-cols-1 gap-3 text-ink dark:text-ink-dark')}>
      {delegation && (
        <Alert
          className={slot.cls('delegation')}
          style={slot.sty('delegation')}
          type="warning"
          message={locale.delegationTitle}
          description={locale.delegationText(delegation.to, delegation.until)}
          action={
            delegation.onEnd && (
              <Button size="small" onClick={delegation.onEnd}>
                {locale.endDelegation}
              </Button>
            )
          }
        />
      )}
      <Tabs
        className={slot.cls('tabs')}
        style={slot.sty('tabs')}
        type="line"
        items={tabItems}
        activeKey={tab}
        onChange={(k) => setTab(k as InboxTab) /* the tab keys are TAB_KEYS */}
        destroyOnHidden
        tabBarExtraContent={
          searchable ? (
            <Input
              size="small"
              allowClear
              prefix={<Search className="size-3.5" />}
              placeholder={locale.search}
              aria-label={locale.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={slot.cls('search', 'w-56')}
              style={slot.sty('search')}
            />
          ) : undefined
        }
      />
      <ReasonModal
        open={!!rejecting}
        danger
        title={locale.rejectTitle(rejectingItems.length)}
        description={
          <>
            {rejectingItems.map((i) => i.number).join(', ')}. {locale.rejectDescription}
          </>
        }
        reasons={rejectReasons}
        okText={locale.reject}
        onOk={confirmReject}
        onCancel={() => setRejecting(null)}
        locale={locale.reasonModal}
      />
    </div>
  );
}
