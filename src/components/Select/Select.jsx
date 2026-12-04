import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { Check, ChevronDown, CircleX, Loader2, Search, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { HEIGHT, ROUNDED, cx, unless } from '../../lib/cx.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { FIELD_SIZES, fieldBox, fullWidthUnless, nameProps, useControlled, useFieldProps } from '../Form/context.js';
import { getValue } from '../Table/tableUtils.js';
import { textOf } from './textOf.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronDown, CircleX, Loader2, Search, X };

const defaultFilter = (input, option) => textOf(option.label).toLowerCase().includes(input.toLowerCase());
/** With columns, typing searches the label and every column's value (e.g. code, name, unit). */
const columnFilter = (columns) => (input, option) => {
  const q = input.toLowerCase();
  return [option.label, ...columns.map((c) => getValue(option, c.dataIndex))].some((v) => textOf(v ?? '').toLowerCase().includes(q));
};
const cellValue = (option, col, i) => (col.render ? col.render(getValue(option, col.dataIndex), option, i) : getValue(option, col.dataIndex));

const DEFAULT_LOCALE = { notFound: 'No data', clear: 'Clear', remove: (label) => `Remove ${label}` };

/**
 * Dropdown select.
 * onChange receives (value, option) — value is an array in multiple mode.
 *
 * @param {{label, value, disabled?}[]} options
 * @param {any} value
 * @param {any} defaultValue
 * @param {(value, option) => void} onChange
 * @param {'multiple'} mode
 * @param {boolean} showSearch      type to filter the options (always on in multiple mode)
 * @param {boolean|(input, option) => boolean} filterOption
 * @param {boolean} allowClear
 * @param {boolean} loading
 * @param {React.ReactNode} notFoundContent
 * @param {number} listHeight        max height of the dropdown list
 * @param {{title, dataIndex, width?, align?, render?}[]} columns   show the options as table rows with
 *        these columns (a lookup list, e.g. code / name / unit / last price); search covers every column.
 *        Each option still needs value and label (the label is what the field shows once chosen)
 * @param {number} popupWidth        dropdown width in px (with columns default: the columns' widths, at least the field's)
 */
export default function Select({
  locale: localeProp,
  options = [],
  value: valueProp,
  defaultValue,
  onChange,
  mode,
  showSearch = false,
  filterOption = true,
  allowClear = false,
  loading = false,
  placeholder,
  notFoundContent: notFoundContentProp,
  listHeight = 256,
  columns,
  popupWidth,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  variant: variantProp,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
}) {
  const { Check, ChevronDown, CircleX, Loader2, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('Select', DEFAULT_LOCALE, localeProp);
  const notFoundContent = notFoundContentProp ?? locale.notFound;
  const multiple = mode === 'multiple';
  const searchable = showSearch || multiple;
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
  const [value, setValue] = useControlled(valueProp, defaultValue ?? (multiple ? [] : undefined));
  const selectedList = multiple ? (value ?? []) : value === undefined || value === null ? [] : [value];

  const [open, setOpen] = useState(false);
  // Esc is handled in onKeyDown; registering keeps a Modal around the Select from closing too.
  useEscapeLayer(open);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const s = FIELD_SIZES[size];

  const table = Array.isArray(columns) && columns.length > 0;
  const matches = typeof filterOption === 'function' ? filterOption : table ? columnFilter(columns) : defaultFilter;
  const filtered = searchable && search && filterOption ? options.filter((o) => matches(search, o)) : options;
  // the combobox role and its state sit on the div, or on the search input when there is one
  const combo = {
    role: 'combobox',
    'aria-expanded': open,
    'aria-controls': listId,
    'aria-haspopup': 'listbox',
    'aria-activedescendant': open && filtered[active] ? `${listId}-${active}` : undefined,
    'aria-invalid': status === 'error' || undefined,
  };
  // with columns: fixed widths stay, the others share the rest; the last track holds the check mark
  const gridColumns = table ? [...columns.map((c) => (c.width ? `${c.width}px` : 'minmax(6rem, 1fr)')), '1rem'].join(' ') : undefined;
  const wantedWidth = popupWidth ?? (table ? columns.reduce((sum, c) => sum + (c.width ?? 160), 0) + 56 : undefined);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 200) + 8 && r.top > below;
    // never taller than the room on the chosen side, so the last option can always be reached
    const room = (up ? r.top : below) - 12;
    // a wider lookup list starts at the field's left edge but stays inside the window
    const width = Math.min(Math.max(r.width, wantedWidth ?? 0), window.innerWidth - 16);
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(80, Math.min(listHeight, room)),
    });
  }, [listHeight, wantedWidth]);

  const openList = () => {
    if (disabled || open) return;
    place();
    setOpen(true);
    const idx = filtered.findIndex((o) => selectedList.includes(o.value));
    setActive(Math.max(0, idx));
  };
  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);

  // Close on outside click; follow the trigger on scroll/resize.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !triggerRef.current?.contains(e.target) && !listRef.current?.contains(e.target) && close();
    const onMove = (e) => !listRef.current?.contains(e.target) && place();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    // the trigger grows when chosen tags wrap to a new line (mode="multiple"); keep the list below it
    const ro = new ResizeObserver(() => place());
    if (triggerRef.current) ro.observe(triggerRef.current);
    return () => {
      ro.disconnect();
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  // Keep the active option visible.
  useLayoutEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const choose = (option) => {
    if (!option || option.disabled) return;
    if (multiple) {
      const next = selectedList.includes(option.value) ? selectedList.filter((v) => v !== option.value) : [...selectedList, option.value];
      setValue(next);
      onChange?.(next, options.filter((o) => next.includes(o.value)));
      setSearch('');
      inputRef.current?.focus();
    } else {
      setValue(option.value);
      onChange?.(option.value, option);
      close();
      (searchable ? inputRef.current : triggerRef.current)?.focus();
    }
  };

  const clear = (e) => {
    e.stopPropagation();
    const next = multiple ? [] : undefined;
    setValue(multiple ? [] : null);
    onChange?.(next, multiple ? [] : undefined);
  };

  const removeTag = (v, e) => {
    e.stopPropagation();
    const next = selectedList.filter((x) => x !== v);
    setValue(next);
    onChange?.(next, options.filter((o) => next.includes(o.value)));
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (!open && ['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) && !(e.key === ' ' && searchable)) {
      e.preventDefault();
      openList();
      return;
    }
    if (!open) {
      if (e.key === 'Backspace' && multiple && !search && selectedList.length) removeTag(selectedList.at(-1), e);
      return;
    }
    const move = (dir) => {
      let i = active;
      for (let n = 0; n < filtered.length; n++) {
        i = (i + dir + filtered.length) % filtered.length;
        if (!filtered[i].disabled) break;
      }
      setActive(i);
    };
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(filtered[active]);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      close();
    } else if (e.key === 'Backspace' && multiple && !search && selectedList.length) {
      removeTag(selectedList.at(-1), e);
    }
  };

  const labelOf = (v) => options.find((o) => o.value === v)?.label ?? String(v);
  const hasValue = selectedList.length > 0;

  return (
    <>
      <div
        ref={triggerRef}
        {...(searchable ? {} : { id, tabIndex: disabled ? -1 : 0, ...combo, ...nameProps(ariaLabel, ariaLabelledby, labelId), 'aria-disabled': disabled || undefined })}
        onClick={() => (open && !searchable ? close() : (openList(), inputRef.current?.focus()))}
        onKeyDown={onKeyDown}
        className={cx(
          'group/field relative flex cursor-pointer items-center gap-1 pr-8 outline-none',
          fullWidthUnless(className),
          multiple ? 'min-h-8 flex-wrap py-0.5 pl-1' : cx(unless(className, s.h, HEIGHT), s.pl),
          s.text,
          fieldBox({ status, disabled, variant, active: open, rounded: unless(className, 'rounded-md', ROUNDED) }),
          disabled && 'cursor-not-allowed',
          className
        )}
      >
        {multiple &&
          selectedList.map((v) => (
            <span key={String(v)} className="flex h-6 max-w-full items-center gap-1 rounded bg-black/5 pr-1 pl-2 text-sm dark:bg-white/10">
              <span className="truncate">{labelOf(v)}</span>
              {!disabled && (
                <button type="button" aria-label={locale.remove(labelOf(v))} onClick={(e) => removeTag(v, e)} className="cursor-pointer text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark">
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

        {searchable ? (
          <span className={cx('relative flex min-w-[4ch] flex-1 items-center', multiple && 'pl-1')}>
            {!multiple && !search && hasValue && <span className="pointer-events-none absolute inset-0 truncate">{labelOf(selectedList[0])}</span>}
            {!search && !hasValue && placeholder && (
              <span className="pointer-events-none absolute inset-0 truncate text-ink/65 dark:text-ink-dark/65">{placeholder}</span>
            )}
            <input
              ref={inputRef}
              id={id}
              value={search}
              disabled={disabled}
              autoComplete="off"
              aria-autocomplete="list"
              {...combo}
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledby}
              onChange={(e) => {
                setSearch(e.target.value);
                setActive(0);
                if (!open) openList();
              }}
              onFocus={() => !open && openList()}
              className={cx('h-6 w-full min-w-0 bg-transparent outline-none', !multiple && hasValue && !search && 'caret-ink')}
            />
          </span>
        ) : (
          <span className={cx('flex-1 truncate', !hasValue && 'text-ink/65 dark:text-ink-dark/65')}>
            {hasValue ? labelOf(selectedList[0]) : placeholder}
          </span>
        )}

        <span className="pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4">
          {loading ? <Loader2 className="animate-spin" /> : open && searchable ? <Search /> : <ChevronDown />}
        </span>
        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            className="absolute top-1/2 right-2.5 flex -translate-y-1/2 cursor-pointer bg-surface text-ink/65 dark:text-ink-dark/65 opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 hover:text-ink/70 dark:hover:text-ink-dark/70 dark:bg-surface-dark [&_svg]:size-4"
          >
            <CircleX />
          </button>
        )}
      </div>

      {open &&
        pos &&
        createPortal(
          // the wrapper holds the rounded corners and clips the list's scrollbar to them
          <div
            data-popup
            ref={listRef}
            style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
            className="z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
          >
            {table && (
              // column titles above the rows (not options, so outside the listbox)
              <div
                aria-hidden="true"
                className="grid gap-3 border-b border-line px-4 py-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:border-line-dark dark:text-ink-dark/65"
                style={{ gridTemplateColumns: gridColumns }}
              >
                {columns.map((c, i) => (
                  <span key={c.key ?? i} className={cx('truncate', c.align === 'right' && 'text-right', c.align === 'center' && 'text-center')}>
                    {c.title}
                  </span>
                ))}
              </div>
            )}
            <ul
              id={listId}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              style={{ maxHeight: pos.maxHeight - 2 - (table ? 33 : 0) }}
              className="overflow-auto p-1 [scrollbar-width:thin]"
            >
              {filtered.length === 0 ? (
                <li className="px-3 py-4 text-center text-ink/65 dark:text-ink-dark/65">{notFoundContent}</li>
              ) : (
                filtered.map((o, i) => {
                  const selected = selectedList.includes(o.value);
                  return (
                    <li
                      key={String(o.value)}
                      id={`${listId}-${i}`}
                      data-index={i}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={o.disabled || undefined}
                      onMouseEnter={() => !o.disabled && setActive(i)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(o)}
                      style={table ? { gridTemplateColumns: gridColumns } : undefined}
                      className={cx(
                        table ? 'grid items-center gap-3 rounded-md px-3 py-1.5' : 'flex items-center gap-2 rounded-md px-3 py-1.5',
                        o.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
                        // chosen options: primary text + a check (no filled row); the hovered / keyboard row gets the grey
                        selected && 'font-medium text-primary dark:text-primary-light',
                        i === active && !o.disabled && 'bg-black/5 dark:bg-white/10'
                      )}
                    >
                      {table ? (
                        columns.map((c, ci) => (
                          <span key={c.key ?? ci} className={cx('min-w-0 truncate', c.align === 'right' && 'text-right tabular-nums', c.align === 'center' && 'text-center')}>
                            {cellValue(o, c, i)}
                          </span>
                        ))
                      ) : (
                        <span className="flex-1 truncate">{o.label}</span>
                      )}
                      {selected ? <Check strokeWidth={2.5} className="size-4 shrink-0" /> : table && <span />}
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
