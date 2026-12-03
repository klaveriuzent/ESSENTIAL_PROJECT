import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, CircleX, Loader2, Search, X } from '../../lib/icons.jsx';
import { HEIGHT, ROUNDED, cx, unless } from '../../lib/cx.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { FIELD_SIZES, fieldBox, fullWidthUnless, useControlled, useFieldProps } from '../Form/context.js';
import { textOf } from './textOf.js';

const defaultFilter = (input, option) => textOf(option.label).toLowerCase().includes(input.toLowerCase());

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
 */
export default function Select({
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
  notFoundContent = 'No data',
  listHeight = 256,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  variant: variantProp,
  className,
}) {
  const multiple = mode === 'multiple';
  const searchable = showSearch || multiple;
  const { size, disabled, status, id, variant } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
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

  const filtered =
    searchable && search && filterOption
      ? options.filter((o) => (typeof filterOption === 'function' ? filterOption(search, o) : defaultFilter(search, o)))
      : options;

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 200) + 8 && r.top > below;
    // never taller than the room on the chosen side, so the last option can always be reached
    const room = (up ? r.top : below) - 12;
    setPos({
      left: r.left,
      width: r.width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(80, Math.min(listHeight, room)),
    });
  }, [listHeight]);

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
        id={searchable ? undefined : id}
        role="combobox"
        tabIndex={disabled || searchable ? -1 : 0}
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-invalid={status === 'error' || undefined}
        aria-disabled={disabled || undefined}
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
                <button type="button" aria-label={`Remove ${labelOf(v)}`} onClick={(e) => removeTag(v, e)} className="cursor-pointer text-ink/45 dark:text-ink-dark/45 hover:text-ink">
                  <X className="size-3" />
                </button>
              )}
            </span>
          ))}

        {searchable ? (
          <span className={cx('relative flex min-w-[4ch] flex-1 items-center', multiple && 'pl-1')}>
            {!multiple && !search && hasValue && <span className="pointer-events-none absolute inset-0 truncate">{labelOf(selectedList[0])}</span>}
            {!search && !hasValue && placeholder && (
              <span className="pointer-events-none absolute inset-0 truncate text-ink/40 dark:text-ink-dark/40">{placeholder}</span>
            )}
            <input
              ref={inputRef}
              id={id}
              value={search}
              disabled={disabled}
              autoComplete="off"
              aria-autocomplete="list"
              aria-controls={listId}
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
          <span className={cx('flex-1 truncate', !hasValue && 'text-ink/40 dark:text-ink-dark/40')}>
            {hasValue ? labelOf(selectedList[0]) : placeholder}
          </span>
        )}

        <span className="pointer-events-none absolute top-1/2 right-2.5 flex -translate-y-1/2 text-ink/40 dark:text-ink-dark/40 [&_svg]:size-4">
          {loading ? <Loader2 className="animate-spin" /> : open && searchable ? <Search /> : <ChevronDown />}
        </span>
        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            aria-label="Clear"
            onClick={clear}
            className="absolute top-1/2 right-2.5 flex -translate-y-1/2 cursor-pointer bg-surface text-ink/40 dark:text-ink-dark/40 opacity-0 group-hover/field:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 hover:text-ink/70 dark:hover:text-ink-dark/70 dark:bg-surface-dark [&_svg]:size-4"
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
            <ul
              id={listId}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              style={{ maxHeight: pos.maxHeight - 2 }}
              className="overflow-auto p-1 [scrollbar-width:thin]"
            >
              {filtered.length === 0 ? (
                <li className="px-3 py-4 text-center text-ink/45 dark:text-ink-dark/45">{notFoundContent}</li>
              ) : (
                filtered.map((o, i) => {
                  const selected = selectedList.includes(o.value);
                  return (
                    <li
                      key={String(o.value)}
                      data-index={i}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={o.disabled || undefined}
                      onMouseEnter={() => !o.disabled && setActive(i)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => choose(o)}
                      className={cx(
                        'flex items-center gap-2 rounded-md px-3 py-1.5',
                        o.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
                        // chosen options: primary text + a check (no filled row); the hovered / keyboard row gets the grey
                        selected && 'font-medium text-primary',
                        i === active && !o.disabled && 'bg-black/5 dark:bg-white/10'
                      )}
                    >
                      <span className="flex-1 truncate">{o.label}</span>
                      {selected && <Check strokeWidth={2.5} className="size-4 shrink-0" />}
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
