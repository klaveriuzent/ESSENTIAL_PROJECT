import { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cx } from '../../lib/cx.js';
import { useControlled } from '../Form/context.js';
import Input from '../Input/Input.jsx';
import Select from '../Select/Select.jsx';

const DEFAULT_LOCALE = {
  itemsPerPage: '/ page',
  jumpTo: 'Go to',
  prevPage: 'Previous page',
  nextPage: 'Next page',
  prev5: 'Previous 5 pages',
  next5: 'Next 5 pages',
};

/** Page numbers with ellipses: 1 … 4 5 6 … 20 */
function pageItems(current, count) {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, Math.min(current - 2, count - 5));
  const end = Math.min(count - 1, Math.max(current + 2, 6));
  if (start > 2) items.push('prev-more');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < count - 1) items.push('next-more');
  items.push(count);
  return items;
}

/** Ellipsis that turns into a double arrow on hover. */
function JumpButton({ dir, onClick, label, className, disabled }) {
  const Icon = dir < 0 ? ChevronsLeft : ChevronsRight;
  return (
    <button type="button" title={label} aria-label={label} disabled={disabled} onClick={onClick} className={cx('group', className)}>
      <span className="tracking-widest text-ink/35 group-hover:hidden dark:text-ink-dark/35">•••</span>
      <Icon className="hidden size-4 text-primary group-hover:block" />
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
 * @param {'default'|'small'} size
 * @param {'start'|'center'|'end'} align
 * @param {boolean} hideOnSinglePage
 * @param {boolean} disabled
 * @param {object} locale                    override texts
 */
export default function Pagination({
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
  size = 'default',
  align = 'end',
  hideOnSinglePage = false,
  disabled = false,
  locale: localeProp,
  className,
}) {
  const locale = { ...DEFAULT_LOCALE, ...localeProp };
  const [pageSize, setPageSize] = useControlled(pageSizeProp, defaultPageSize);
  const [rawCurrent, setCurrent] = useControlled(currentProp, defaultCurrent);
  const count = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, rawCurrent), count);
  const [jump, setJump] = useState('');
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
    setJump('');
  };

  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);
  const box = small ? 'h-6 min-w-6 text-sm' : 'h-8 min-w-8 text-sm';
  const button = cx(
    'flex cursor-pointer items-center justify-center rounded px-1.5 transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent dark:hover:bg-white/10',
    box
  );
  const sizes = [...new Set([...pageSizeOptions, pageSize])].sort((a, b) => a - b);

  return (
    <nav
      aria-label="Pagination"
      className={cx(
        'flex flex-wrap items-center gap-x-1.5 gap-y-2 text-ink dark:text-ink-dark',
        { start: 'justify-start', center: 'justify-center', end: 'justify-end' }[align],
        disabled && 'pointer-events-none opacity-50',
        className
      )}
    >
      {showTotal && <span className="mr-2 text-sm text-ink/70 dark:text-ink-dark/70">{showTotal(total, [from, to])}</span>}

      <button type="button" aria-label={locale.prevPage} disabled={disabled || current <= 1} onClick={() => go(current - 1)} className={button}>
        <ChevronLeft className="size-4" />
      </button>

      {simple ? (
        <span className="flex items-center gap-1.5 text-sm">
          <Input
            size={small ? 'small' : 'middle'}
            value={jump === '' ? String(current) : jump}
            onChange={(e) => setJump(e.target.value.replace(/\D/g, ''))}
            onPressEnter={jumpTo}
            onBlur={jumpTo}
            disabled={disabled}
            aria-label="Page"
            className="w-12 text-center"
          />
          <span className="text-ink/50">/</span>
          <span>{count}</span>
        </span>
      ) : (
        pageItems(current, count).map((p) =>
          typeof p === 'number' ? (
            <button
              key={p}
              type="button"
              aria-current={p === current ? 'page' : undefined}
              disabled={disabled}
              onClick={() => go(p)}
              className={cx(button, p === current && 'border border-primary font-medium text-primary hover:bg-transparent')}
            >
              {p}
            </button>
          ) : (
            <JumpButton
              key={p}
              dir={p === 'prev-more' ? -1 : 1}
              label={p === 'prev-more' ? locale.prev5 : locale.next5}
              disabled={disabled}
              onClick={() => go(current + (p === 'prev-more' ? -5 : 5))}
              className={button}
            />
          )
        )
      )}

      <button type="button" aria-label={locale.nextPage} disabled={disabled || current >= count} onClick={() => go(current + 1)} className={button}>
        <ChevronRight className="size-4" />
      </button>

      {!simple && (showSizeChanger ?? total > 50) && (
        <Select
          size={small ? 'small' : 'middle'}
          disabled={disabled}
          value={pageSize}
          onChange={changeSize}
          options={sizes.map((s) => ({ label: `${s} ${locale.itemsPerPage}`, value: s }))}
          className="ml-1 w-32"
        />
      )}

      {!simple && showQuickJumper && (
        <span className="ml-1 flex items-center gap-1.5 text-sm text-ink/70 dark:text-ink-dark/70">
          {locale.jumpTo}
          <Input
            size={small ? 'small' : 'middle'}
            value={jump}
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
