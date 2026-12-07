import { Fragment, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import Select from '../Select/Select.tsx';
import { pageItems } from '@klaveriuzent/essential-ui-core/Pagination/pageItems.js';
import { PAGINATION_PARTS, paginationLook, paginationRootClass } from '@klaveriuzent/essential-ui-core/recipes/pagination.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';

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
      <span className={PAGINATION_PARTS.jumpDots}>•••</span>
      <Icon className={PAGINATION_PARTS.jumpIcon} />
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
  const look = paginationLook({ size, variant, simple });
  const { minimal, button } = look;
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);
  // part props computed once per render, not per page button
  const itemProps = slot('item', button);
  const activeProps = slot('item', look.active);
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
      {...slot('prev', look.prev)}
    >
      <ChevronLeft className={PAGINATION_PARTS.arrow} />
      {locale.prevText}
    </button>
  ) : (
    <button type="button" aria-label={locale.prevPage} disabled={disabled || current <= 1} onClick={() => go(current - 1)} {...slot('prev', button)}>
      <ChevronLeft className={PAGINATION_PARTS.arrow} />
    </button>
  );
  const nextButton = minimal ? (
    <button
      type="button"
      aria-label={locale.nextPage}
      disabled={disabled || current >= count}
      onClick={() => go(current + 1)}
      {...slot('next', look.next)}
    >
      {locale.nextText}
      <ChevronRight className={PAGINATION_PARTS.arrow} />
    </button>
  ) : (
    <button type="button" aria-label={locale.nextPage} disabled={disabled || current >= count} onClick={() => go(current + 1)} {...slot('next', button)}>
      <ChevronRight className={PAGINATION_PARTS.arrow} />
    </button>
  );

  return (
    <nav
      aria-label="Pagination"
      {...rest}
      {...slot('root', paginationRootClass({ align, disabled }))}
    >
      {showTotal && <span {...slot('total', PAGINATION_PARTS.total)}>{showTotal(total, [from, to])}</span>}

      {minimal ? (
        <>
          {render(current - 1, 'prev', prevButton)}
          <span {...slot('page-of', PAGINATION_PARTS.pageOf)} aria-live="polite">
            {locale.pageOf(current, count)}
          </span>
          {render(current + 1, 'next', nextButton)}
        </>
      ) : (
        render(current - 1, 'prev', prevButton)
      )}

      {minimal ? null : simple ? (
        <span {...slot('simple', PAGINATION_PARTS.simple)}>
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
          className={slot.cls('size-changer', PAGINATION_PARTS.sizeChanger)}
          style={slot.sty('size-changer')}
        />
      )}

      {!simple && showQuickJumper && (
        <span {...slot('quick-jumper', PAGINATION_PARTS.quickJumper)}>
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
