import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { CircleX, Loader2 } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { HEIGHT, ROUNDED, cx, unless } from '../../lib/cx.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { FIELD_SIZES, fieldBox, fullWidthUnless, innerInput, useControlled, useFieldProps } from '../Form/context.js';
import { filterOptions, nextEnabled, normalizeOptions, splitMatch } from './autoCompleteUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleX, Loader2 };

const DEFAULT_LOCALE = {
  notFound: 'No matches',
  loading: 'Searching…',
  clear: 'Clear',
};

const iconSlot = 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4';

/** Label with the typed text in bold; non-text labels are shown as they are. */
export function Highlight({ text, query }) {
  if (typeof text !== 'string' && typeof text !== 'number') return text;
  return splitMatch(text, query).map((p, i) =>
    p.match ? (
      <mark key={i} className="bg-transparent font-semibold text-primary dark:text-primary-light">
        {p.text}
      </mark>
    ) : (
      <span key={i}>{p.text}</span>
    )
  );
}

/**
 * Free text field with suggestions below it. The value is whatever is typed; picking a suggestion
 * fills it in. onChange receives the text.
 *
 * @param {(string|{value, label?, description?, disabled?})[]} options
 * @param {string} value / defaultValue
 * @param {(text: string) => void} onChange
 * @param {(value, option) => void} onSelect
 * @param {(text: string) => void} onSearch   called as the user types, e.g. to load options from a server
 * @param {boolean|(input, option) => boolean} filterOption   true (default): label contains the text;
 *                                false: show options as given (they come from onSearch already filtered)
 * @param {boolean} loading       a spinner while onSearch results are on the way
 * @param {boolean} backfill      moving through the list with the arrow keys fills the field
 * @param {boolean} allowClear
 * @param {boolean} highlight     bold the typed text inside each suggestion (default true)
 * @param {React.ReactNode} prefix
 * @param {number} listHeight     max height of the list
 * @param {boolean} defaultActiveFirstOption   Enter picks the first suggestion without moving to it first
 */
export default function AutoComplete({
  options: optionsProp = [],
  value: valueProp,
  defaultValue = '',
  onChange,
  onSelect,
  onSearch,
  onFocus,
  onBlur,
  filterOption = true,
  loading = false,
  backfill = false,
  allowClear = false,
  highlight = true,
  defaultActiveFirstOption = true,
  placeholder,
  prefix,
  notFoundContent,
  listHeight = 256,
  locale: localeProp,
  size: sizeProp,
  status: statusProp,
  disabled: disabledProp,
  id: idProp,
  variant: variantProp,
  className,
  name,
  'aria-label': ariaLabel,
}) {
  const { CircleX, Loader2 } = useIcons(ICONS);
  const locale = useComponentLocale('AutoComplete', DEFAULT_LOCALE, localeProp);
  const { size, disabled, status, id, variant } = useFieldProps({ size: sizeProp, disabled: disabledProp, status: statusProp, id: idProp, variant: variantProp });
  const [rawValue, setValue] = useControlled(valueProp, defaultValue);
  const text = rawValue ?? '';
  const s = FIELD_SIZES[size];

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [typed, setTyped] = useState(text); // what the user typed (backfill may show another text)
  const [pos, setPos] = useState(null);
  useEscapeLayer(open);

  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const optionId = (i) => `${listId}-o${i}`;

  const options = useMemo(() => normalizeOptions(optionsProp), [optionsProp]);
  const shown = useMemo(() => filterOptions(options, typed, filterOption), [options, typed, filterOption]);
  const query = highlight ? typed : '';

  const place = useCallback(() => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom;
    const up = below < Math.min(listHeight, 200) + 8 && r.top > below;
    const room = (up ? r.top : below) - 12;
    setPos({
      left: r.left,
      width: r.width,
      top: up ? undefined : r.bottom + 4,
      bottom: up ? window.innerHeight - r.top + 4 : undefined,
      maxHeight: Math.max(80, Math.min(listHeight, room)),
    });
  }, [listHeight]);

  const show = () => {
    if (disabled) return;
    place();
    setOpen(true);
  };
  const close = useCallback(() => {
    setOpen(false);
    setActive(-1);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !boxRef.current?.contains(e.target) && !listRef.current?.contains(e.target) && close();
    const onMove = (e) => !listRef.current?.contains(e.target) && place();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  // a value set from outside (e.g. a Form reset) becomes the search text while the list is closed
  useEffect(() => {
    if (!open) setTyped(text);
  }, [text, open]);

  // the first suggestion is ready for Enter as soon as the list changes
  useEffect(() => {
    if (!open) return;
    setActive(defaultActiveFirstOption ? nextEnabled(shown, -1, 1) : -1);
  }, [shown, open, defaultActiveFirstOption]);

  useLayoutEffect(() => {
    if (open && active >= 0) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const setText = (t) => {
    setValue(t);
    onChange?.(t);
  };

  const onInput = (e) => {
    const t = e.target.value;
    setTyped(t);
    setText(t);
    onSearch?.(t);
    show();
  };

  const choose = (o) => {
    if (!o || o.disabled) return;
    const t = String(o.value);
    setTyped(t);
    setText(t);
    onSelect?.(o.value, o);
    close();
  };

  const move = (dir) => {
    const next = nextEnabled(shown, active, dir);
    if (next === -1) return;
    setActive(next);
    if (backfill) {
      setValue(String(shown[next].value));
      onChange?.(String(shown[next].value));
    }
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return show();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      if (open && active >= 0 && shown[active]) {
        e.preventDefault();
        choose(shown[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        if (backfill && text !== typed) setText(typed); // undo the backfilled text
        close();
      }
    } else if (e.key === 'Tab') close();
  };

  const clear = () => {
    setTyped('');
    setText('');
    onSearch?.('');
    inputRef.current?.focus();
  };

  const listOpen = open && pos && (shown.length > 0 || loading || (typed.trim() !== '' && notFoundContent !== null));

  return (
    <>
      <span
        ref={boxRef}
        className={cx(
          'flex items-center gap-2',
          fullWidthUnless(className),
          unless(className, s.h, HEIGHT),
          s.px,
          s.text,
          fieldBox({ status, disabled, variant, active: !!listOpen, rounded: unless(className, 'rounded-md', ROUNDED) }),
          className
        )}
      >
        {prefix && <span className={iconSlot}>{prefix}</span>}
        <input
          ref={inputRef}
          id={id}
          name={name}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-label={ariaLabel}
          aria-autocomplete="list"
          aria-expanded={!!listOpen}
          aria-controls={listId}
          aria-activedescendant={listOpen && active >= 0 ? optionId(active) : undefined}
          aria-invalid={status === 'error' || undefined}
          onChange={onInput}
          onKeyDown={onKeyDown}
          onFocus={(e) => {
            if (options.length) show();
            onFocus?.(e);
          }}
          onBlur={onBlur}
          onClick={() => !open && show()}
          className={innerInput}
        />
        {loading && (
          <span className={iconSlot}>
            <Loader2 className="animate-spin" />
          </span>
        )}
        {allowClear && text !== '' && !disabled && (
          <button type="button" aria-label={locale.clear} onClick={clear} className={cx(iconSlot, 'cursor-pointer hover:text-ink/70 dark:hover:text-ink-dark/70')}>
            <CircleX />
          </button>
        )}
      </span>

      {listOpen &&
        createPortal(
          <div
            data-popup
            ref={listRef}
            style={{ position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
            className="z-[1050] overflow-hidden rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark"
          >
            <ul id={listId} role="listbox" aria-label={ariaLabel} style={{ maxHeight: pos.maxHeight - 2 }} className="overflow-auto p-1 [scrollbar-width:thin]">
              {shown.length === 0 ? (
                <li className="flex items-center justify-center gap-2 px-3 py-3 text-ink/65 dark:text-ink-dark/65">
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {locale.loading}
                    </>
                  ) : (
                    (notFoundContent ?? locale.notFound)
                  )}
                </li>
              ) : (
                shown.map((o, i) => (
                  <li
                    key={`${String(o.value)}-${i}`}
                    id={optionId(i)}
                    data-index={i}
                    role="option"
                    aria-selected={i === active}
                    aria-disabled={o.disabled || undefined}
                    onMouseEnter={() => !o.disabled && setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    className={cx(
                      'flex flex-col rounded-md px-3 py-1.5',
                      o.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
                      i === active && !o.disabled && 'bg-black/5 dark:bg-white/10'
                    )}
                  >
                    <span className="truncate">
                      <Highlight text={o.label} query={query} />
                    </span>
                    {o.description && <span className="truncate text-xs text-ink/65 dark:text-ink-dark/65">{o.description}</span>}
                  </li>
                ))
              )}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
