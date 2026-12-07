import { useEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronLeft, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Button from '../Button/Button.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import Tag from '../Tag/Tag.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { splitActions } from '@klaveriuzent/essential-ui-core/DocumentHeader/headerUtils.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

const Ellipsis = createIcon('Ellipsis', [
  ['circle', { cx: 12, cy: 12, r: 1 }],
  ['circle', { cx: 19, cy: 12, r: 1 }],
  ['circle', { cx: 5, cy: 12, r: 1 }],
]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, Ellipsis };

const DEFAULT_LOCALE = {
  back: 'Back',
  more: 'More',
  actions: 'Actions',
};

/** Width of the header (px) under which the actions fold into one button + menu. */
const useNarrow = (ref, below) => {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < below));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, below]);
  return narrow;
};

/** True while a sticky header is stuck to the top (its sentinel has scrolled out of view). */
const useStuck = (sentinel, enabled) => {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!enabled || !el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [sentinel, enabled]);
  return stuck;
};

/**
 * The top of a document page (PR, PO, invoice, ...): its type, number and status, key facts, and
 * the actions allowed for the current status. Actions that don't fit go into a "more" menu; on a
 * narrow screen only the main action stays a button, on a row under the number (which wraps rather
 * than being cut short).
 *
 * @param {React.ReactNode} type        document type label, e.g. "Purchase Order"
 * @param {React.ReactNode} number      e.g. "PO-2026-000123"
 * @param {React.ReactNode} title       optional line under the number
 * @param {string} status               current status key (used to pick the actions)
 * @param {{label, color}|React.ReactNode} statusTag   how the status is shown (Tag color presets)
 * @param {{label, value}[]} meta       key facts: creator, dates, vendor, amount...
 * @param {{ key, label, icon?, type?, danger?, onClick?, disabled?, loading?, statuses?, can?, hidden?, overflow? }[]} actions
 *        statuses: shown only in these statuses; can: false / (status) => boolean for permissions;
 *        overflow: always in the "more" menu
 * @param {number} maxActions           buttons shown before the menu (default 3)
 * @param {number} collapseBelow        header width (px) under which actions fold (default 640)
 * @param {() => void} onBack           shows a back button
 * @param {React.ReactNode} breadcrumb  e.g. a <Breadcrumb>, above the title
 * @param {React.ReactNode} extra       content on the right of the title row, before the actions
 * @param {boolean} sticky              stays at the top while scrolling (with a shadow once stuck)
 * @param {number|string} stickyTop     offset for sticky, e.g. under an app header (default 0)
 * @param {{ [status]: { label, color? } }} statusMap   label + Tag color per status key; shows the tag for `status`
 *                                      when statusTag is left out
 * @param {React.ReactNode} children    content under the meta, e.g. Alerts or Steps
 * @param {object} classNames / styles  class / style per part: root, breadcrumb, back, type, number, status, title,
 *        actions, meta, meta-item, meta-label, meta-value, body (parts carry data-slot="document-header-<part>")
 * Defaults for every DocumentHeader can come from <ConfigProvider components={{ DocumentHeader: {...} }}>.
 */
export default function DocumentHeader(props) {
  const {
  type,
  number,
  title,
  status,
  statusTag,
  meta = [],
  actions = [],
  maxActions = 3,
  collapseBelow = 640,
  onBack,
  breadcrumb,
  extra,
  sticky = false,
  stickyTop = 0,
  statusMap,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest
  } = useComponentProps('DocumentHeader', props);
  const slot = slots('document-header', { className, style, classNames, styles });
  const { ChevronDown, ChevronLeft, Ellipsis } = useIcons(ICONS);
  const locale = useComponentLocale('DocumentHeader', DEFAULT_LOCALE, localeProp);
  const rootRef = useRef(null);
  const sentinelRef = useRef(null);
  const narrow = useNarrow(rootRef, collapseBelow);
  const stuck = useStuck(sentinelRef, sticky);
  const { buttons, menu } = splitActions(actions, { status, max: maxActions, narrow });

  const tagDef = statusTag === undefined && status != null ? statusMap?.[status] : statusTag;
  const tag =
    tagDef && typeof tagDef === 'object' && 'label' in tagDef ? (
      <Tag color={tagDef.color ?? 'default'} className={slot.cls('status')} style={slot.sty('status')}>
        {tagDef.label}
      </Tag>
    ) : (
      tagDef
    );

  const menuItems = menu.map((a) => ({ key: a.key, label: a.label, icon: a.icon, danger: a.danger, disabled: a.disabled }));
  const onMenu = ({ key }) => menu.find((a) => a.key === key)?.onClick?.();

  return (
    <>
      {sticky && <div ref={sentinelRef} aria-hidden="true" className="h-px" style={{ marginBottom: -1 }} />}
      <header
        ref={rootRef}
        {...rest}
        {...slot(
          'root',
          cx(
            'border-b border-line bg-surface px-4 py-3 text-ink sm:px-6 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
            sticky && 'sticky z-20 transition-shadow',
            sticky && stuck && 'shadow-md'
          ),
          sticky ? { top: stickyTop } : undefined
        )}
      >
        {breadcrumb && <div {...slot('breadcrumb', 'mb-2 text-sm')}>{breadcrumb}</div>}
        {/* narrow: the actions move to a row of their own, so the number keeps the full width */}
        <div className={cx('flex items-start gap-3', narrow && 'flex-wrap gap-y-2')}>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={locale.back}
              {...slot('back', '-ml-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark')}
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {type && <div {...slot('type', 'text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65')}>{type}</div>}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 {...slot('number', 'text-xl font-semibold [overflow-wrap:anywhere]')}>{number}</h1>
              {tag}
            </div>
            {title && <div {...slot('title', 'mt-0.5 text-sm text-ink/70 dark:text-ink-dark/70')}>{title}</div>}
          </div>
          {(extra || buttons.length > 0 || menu.length > 0) && (
            <div {...slot('actions', cx('flex shrink-0 items-center gap-2', narrow && 'w-full flex-wrap'))} role="group" aria-label={locale.actions}>
              {extra}
              {buttons.map((a) => (
                <Button
                  key={a.key}
                  type={a.type === 'primary' ? 'primary' : 'default'}
                  danger={a.danger}
                  icon={a.icon}
                  disabled={a.disabled}
                  loading={a.loading}
                  onClick={a.onClick}
                >
                  {a.label}
                </Button>
              ))}
              {menu.length > 0 && (
                <Dropdown menu={{ items: menuItems, onClick: onMenu }} trigger={['click']} placement="bottomRight">
                  {narrow && buttons.length === 0 ? (
                    <Button>
                      {locale.actions}
                      <ChevronDown className="size-4" />
                    </Button>
                  ) : (
                    <Button icon={<Ellipsis />} aria-label={locale.more} />
                  )}
                </Dropdown>
              )}
            </div>
          )}
        </div>
        {meta.length > 0 && (
          <dl {...slot('meta', 'mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:flex sm:flex-wrap')}>
            {meta.map((m, i) => (
              <div key={m.key ?? i} {...slot('meta-item', 'min-w-0')}>
                <dt {...slot('meta-label', 'text-xs text-ink/65 dark:text-ink-dark/65')}>{m.label}</dt>
                <dd {...slot('meta-value', 'truncate font-medium')}>{m.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {children && <div {...slot('body', 'mt-3')}>{children}</div>}
      </header>
    </>
  );
}
