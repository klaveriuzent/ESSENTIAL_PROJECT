import { Fragment, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled } from '../Form/context.js';
import Input from '../Input/Input.jsx';
import Select from '../Select/Select.jsx';
import { pageItems } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight };

const DEFAULT_LOCALE = {
  itemsPerPage: '/ page',
  pageSize: 'Items per page',
  jumpTo: 'Go to',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  prev5: 'Previous 5 pages',
  next5: 'Next 5 pages',
  // variant="minimal"
  prevText: 'Previous',
  nextText: 'Next',
  pageOf: (current, count) => `Page ${current} of ${count}`,
};

/** Ellipsis that turns into a double arrow on hover. */
function JumpButton({ dir, onClick, label, className, disabled, ...slotProps }) {
  const { ChevronsLeft, ChevronsRight } = useIcons(ICONS);
  const Icon = dir < 0 ? ChevronsLeft : ChevronsRight;
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick} {...slotProps} className={cx('group/jump', className)}>
      {/* the arrow also shows on keyboard focus, not only on hover */}
      <span className="tracking-widest text-ink/65 group-hover/jump:hidden group-focus-visible/jump:hidden dark:text-ink-dark/65">•••</span>
      <Icon className="hidden size-4 text-primary dark:text-primary-light group-hover/jump:block group-focus-visible/jump:block" />
    </button>
  );
}

/**
 * Pagination.
 *
 * @param {number} current / defaultCurrent
 * @param {number} pageSize / defaultPageSize
 * @param {number} total                     number of items
 * @param {(page, pageSize) => void} onChange
 * @param {(current, size) => void} onShowSizeChange
 * @param {boolean} showSizeChanger          default: when total > 50
 * @param {number[]} pageSizeOptions
 * @param {(total, [from, to]) => ReactNode} showTotal
 * @param {boolean} showQuickJumper          "Go to [ ]" input
 * @param {boolean} simple                   "< 3 / 12 >" only
 * @param {'outlined'|'pills'|'minimal'} variant   look: outlined (default) = rounded square numbers, the
 *                                           current one outlined; pills = round page numbers, the current one
 *                                           filled; minimal = "Page 3 of 12" between labelled
 *                                           Previous / Next buttons, for narrow places and mobile
 * @param {'default'|'small'} size
 * @param {'start'|'center'|'end'} align
 * @param {boolean} hideOnSinglePage
 * @param {boolean} disabled
 * @param {object} locale                    override texts
 * @param {(page, type, originalElement) => ReactNode} itemRender   replace a button; type is 'page' | 'prev' |
 *                                           'next' | 'jump-prev' | 'jump-next'; return originalElement to keep it
 * @param {object} classNames / styles       class / style per part: root, total, prev, next, item, item-active,
 *                                           jump, simple, page-of, size-changer, quick-jumper
 *                                           (parts carry data-slot="pagination-<part>")
 * Defaults can come from <ConfigProvider components={{ Pagination: {...} }}>.
 */
export default function Pagination(props) {
  const {
  current: currentProp,
  defaultCurrent = 1,
  pageSize: pageSizeProp,
  defaultPageSize = 10,
  total = 0,
  onChange,
  onShowSizeChange,
  showSizeChanger,
  pageSizeOptions = [10, 20, 50, 100],
  showTotal,
  showQuickJumper = false,
  simple = false,
  variant = 'outlined',
  size = 'default',
  align = 'end',
  hideOnSinglePage = false,
  disabled = false,
  locale: localeProp,
  itemRender,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('Pagination', props);
  const slot = slots('pagination', { className, style, classNames, styles });
  const { ChevronLeft, ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Pagination', DEFAULT_LOCALE, localeProp);
  const [pageSize, setPageSize] = useControlled(pageSizeProp, defaultPageSize);
  const [rawCurrent, setCurrent] = useControlled(currentProp, defaultCurrent);
  const count = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, rawCurrent), count);
  // null = not typing; the simple field then shows the current page
  const [jump, setJump] = useState(null);
  const small = size === 'small';

  if (hideOnSinglePage && count <= 1) return null;

  const go = (page, size = pageSize) => {
    const pages = Math.max(1, Math.ceil(total / size));
    const next = Math.min(Math.max(1, page), pages);
    if (next === current && size === pageSize) return;
    setCurrent(next);
    onChange?.(next, size);
  };
  const changeSize = (size) => {
    setPageSize(size);
    onShowSizeChange?.(current, size);
    go(current, size);
  };
  const jumpTo = () => {
    const n = Number.parseInt(jump, 10);
    if (!Number.isNaN(n)) go(n);
    setJump(null);
  };

  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);
  const box = small ? 'h-6 min-w-6 text-sm' : 'h-8 min-w-8 text-sm';
  const pills = variant === 'pills';
  const minimal = variant === 'minimal' && !simple;
  const buttonBase = cx(
    'flex cursor-pointer items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-30',
    // minimal buttons set their own (uneven) padding around the label + arrow
    !minimal && 'px-1.5',
    pills ? 'rounded-full' : 'rounded-md',
    box
  );
  // the current page has no hover tint at all (a dark: hover class used to win over hover:bg-transparent)
  const button = cx(
    buttonBase,
    'hover:bg-black/5 disabled:hover:bg-transparent dark:hover:bg-white/10'
  );
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);
  // part props computed once per render, not per page button
  const itemProps = slot('item', button);
  const activeProps = slot('item', cx(buttonBase, pills ? 'bg-primary font-medium text-white' : 'border border-primary font-medium text-primary dark:text-primary-light'));
  if (classNames?.['item-active']) activeProps.className = tw(activeProps.className, classNames['item-active']);
  if (styles?.['item-active']) activeProps.style = { ...activeProps.style, ...styles['item-active'] };
  const jumpProps = slot('jump', button);
  const render = (page, type, el) => (itemRender ? itemRender(page, type, el) : el);
  const prevButton = minimal ? (
    <button
      type="button"
      aria-label={locale.prevPage}
      disabled={disabled || current <= 1}
      onClick={() => go(current - 1)}
      {...slot('prev', cx(buttonBase, 'gap-1 border border-line pr-3 pl-2 hover:border-primary hover:text-primary dark:hover:text-primary-light disabled:hover:border-line disabled:hover:text-inherit dark:border-line-dark'))}
    >
      <ChevronLeft className="size-4" />
      {locale.prevText}
    </button>
  ) : (
    <button type="button" aria-label={locale.prevPage} disabled={disabled || current <= 1} onClick={() => go(current - 1)} {...slot('prev', button)}>
      <ChevronLeft className="size-4" />
    </button>
  );
  const nextButton = minimal ? (
    <button
      type="button"
      aria-label={locale.nextPage}
      disabled={disabled || current >= count}
      onClick={() => go(current + 1)}
      {...slot('next', cx(buttonBase, 'gap-1 border border-line pr-2 pl-3 hover:border-primary hover:text-primary dark:hover:text-primary-light disabled:hover:border-line disabled:hover:text-inherit dark:border-line-dark'))}
    >
      {locale.nextText}
      <ChevronRight className="size-4" />
    </button>
  ) : (
    <button type="button" aria-label={locale.nextPage} disabled={disabled || current >= count} onClick={() => go(current + 1)} {...slot('next', button)}>
      <ChevronRight className="size-4" />
    </button>
  );

  return (
    <nav
      aria-label="Pagination"
      {...rest}
      {...slot(
        'root',
        cx(
          'flex flex-wrap items-center gap-x-1.5 gap-y-2 text-ink dark:text-ink-dark',
          { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[align],
          disabled && 'pointer-events-none opacity-50'
        )
      )}
    >
      {showTotal && <span {...slot('total', 'mr-2 text-sm text-ink/70 dark:text-ink-dark/70')}>{showTotal(total, [from, to])}</span>}

      {minimal ? (
        <>
          {render(current - 1, 'prev', prevButton)}
          <span {...slot('page-of', 'px-2 text-sm text-ink/70 tabular-nums dark:text-ink-dark/70')} aria-live="polite">
            {locale.pageOf(current, count)}
          </span>
          {render(current + 1, 'next', nextButton)}
        </>
      ) : (
        render(current - 1, 'prev', prevButton)
      )}

      {minimal ? null : simple ? (
        <span {...slot('simple', 'flex items-center gap-1.5 text-sm')}>
          <Input
            size={small ? 'small' : 'middle'}
            value={jump ?? String(current)}
            onChange={(e) => setJump(e.target.value.replace(/\D/g, ''))}
            onPressEnter={jumpTo}
            onBlur={jumpTo}
            disabled={disabled}
            aria-label="Page"
            className="w-12 text-center"
          />
          <span className="text-ink/65 dark:text-ink-dark/65">/</span>
          <span>{count}</span>
        </span>
      ) : (
        pageItems(current, count).map((p) => (
          <Fragment key={p}>
            {typeof p === 'number'
              ? render(
                  p,
                  'page',
                  <button
                    type="button"
                    aria-current={p === current ? 'page' : undefined}
                    disabled={disabled}
                    onClick={() => go(p)}
                    {...(p === current ? activeProps : itemProps)}
                  >
                    {p}
                  </button>
                )
              : render(
                  Math.min(Math.max(1, current + (p === 'prev-more' ? -5 : 5)), count),
                  p === 'prev-more' ? 'jump-prev' : 'jump-next',
                  <JumpButton
                    dir={p === 'prev-more' ? -1 : 1}
                    label={p === 'prev-more' ? locale.prev5 : locale.next5}
                    disabled={disabled}
                    onClick={() => go(current + (p === 'prev-more' ? -5 : 5))}
                    {...jumpProps}
                  />
                )}
          </Fragment>
        ))
      )}

      {!minimal && render(current + 1, 'next', nextButton)}

      {!simple && (showSizeChanger ?? total > 50) && (
        <Select
          size={small ? 'small' : 'middle'}
          disabled={disabled}
          value={pageSize}
          onChange={changeSize}
          aria-label={locale.pageSize}
          options={sizes.map((s) => ({ label: `${s} ${locale.itemsPerPage}`, value: s }))}
          className={slot.cls('size-changer', 'ml-1 w-32')}
          style={slot.sty('size-changer')}
        />
      )}

      {!simple && showQuickJumper && (
        <span {...slot('quick-jumper', 'ml-1 flex items-center gap-1.5 text-sm text-ink/70 dark:text-ink-dark/70')}>
          {locale.jumpTo}
          <Input
            size={small ? 'small' : 'middle'}
            value={jump ?? ''}
            disabled={disabled}
            onChange={(e) => setJump(e.target.value.replace(/\D/g, ''))}
            onPressEnter={jumpTo}
            onBlur={jumpTo}
            aria-label={locale.jumpTo}
            className="w-14"
          />
        </span>
      )}
    </nav>
  );
}
