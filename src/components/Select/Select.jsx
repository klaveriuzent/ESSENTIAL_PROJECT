import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.jsx';
import { Check, ChevronDown, CircleX, Loader2, Search, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useEscapeLayer } from '../../lib/overlay.js';
import { nameProps, useControlled, useFieldPreset, useFieldProps } from '../Form/context.js';
import { cellValue, columnFilter, defaultFilter, flattenOptions, gridColumns as gridColumnsOf, selectPopupPosition, wantedPopupWidth } from '@klaveriuzent/essential-ui-core/Select/select.js';
import {
  SELECT_PARTS,
  selectCell,
  selectHeaderCell,
  selectOption,
  selectRoot,
  selectSearch,
  selectSearchBox,
} from '@klaveriuzent/essential-ui-core/recipes/select.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, ChevronDown, CircleX, Loader2, Search, X };

const DEFAULT_LOCALE = { notFound: 'No data', clear: 'Clear', remove: (label) => `Remove ${label}` };

/**
 * Dropdown select.
 * onChange receives (value, option) — value is an array in multiple mode.
 *
 * @param {{label, value, disabled?}[]} options   an entry { label, options: [...] } is a group with a title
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
 * @param {(option, { selected, index }) => ReactNode} optionRender   content of an option row (without columns)
 * @param {(menu: ReactNode) => ReactNode} popupRender   wrap the list, e.g. to add an "Add new" footer
 * @param {({ label, value, option, closable, onClose }) => ReactNode} tagRender   a chosen tag in multiple mode
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root, value, placeholder, tag, search, arrow, clear,
 *                                       popup, header, list, group, option, empty (parts carry data-slot="select-<part>")
 * Defaults for every Select can come from <ConfigProvider components={{ Select: {...} }}>.
 */
export default function Select(props) {
  const {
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
    optionRender,
    popupRender,
    tagRender,
    popupClassName,
    popupStyle,
    size: _size, // resolved below, so a preset size sits under the Form size
    status: statusProp,
    disabled: _disabled,
    id: idProp,
    variant: _variant,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    className,
    style,
    classNames,
    styles,
    ...rest // data-* and other attributes reach the outer element
  } = useComponentProps('Select', props);
  const slot = slots('select', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const { Check, ChevronDown, CircleX, Loader2, Search, X } = useIcons(ICONS);
  const locale = useComponentLocale('Select', DEFAULT_LOCALE, localeProp);
  const notFoundContent = notFoundContentProp ?? locale.notFound;
  const multiple = mode === 'multiple';
  const searchable = showSearch || multiple;
  // size / disabled / variant: own prop > Form > ConfigProvider preset (not the merged props, so a preset stays under the Form)
  const preset = useFieldPreset('Select');
  const { size, disabled, status, id, variant, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, variant: props.variant, preset });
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

  // groups ({ label, options }) are flattened; the options keep their own objects, the group title is looked up
  const { flat, groupOf } = flattenOptions(options);

  const table = Array.isArray(columns) && columns.length > 0;
  const matches = typeof filterOption === 'function' ? filterOption : table ? columnFilter(columns) : defaultFilter;
  const filtered = searchable && search && filterOption ? flat.filter((o) => matches(search, o)) : flat;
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
  const gridColumns = table ? gridColumnsOf(columns) : undefined;
  const wantedWidth = wantedPopupWidth(columns, popupWidth);

  const place = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    setPos(selectPopupPosition(r, { listHeight, wantedWidth }));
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
      onChange?.(next, flat.filter((o) => next.includes(o.value)));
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
    e?.stopPropagation?.();
    const next = selectedList.filter((x) => x !== v);
    setValue(next);
    onChange?.(next, flat.filter((o) => next.includes(o.value)));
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

  const optionOf = (v) => flat.find((o) => o.value === v);
  const labelOf = (v) => optionOf(v)?.label ?? String(v);
  const hasValue = selectedList.length > 0;

  const tag = (v) => {
    const closable = !disabled;
    if (tagRender) {
      return <Fragment key={String(v)}>{tagRender({ label: labelOf(v), value: v, option: optionOf(v), closable, onClose: (e) => removeTag(v, e) })}</Fragment>;
    }
    return (
      <span key={String(v)} {...slot('tag', SELECT_PARTS.tag)}>
        <span className={SELECT_PARTS.tagLabel}>{labelOf(v)}</span>
        {closable && (
          <button type="button" aria-label={locale.remove(labelOf(v))} onClick={(e) => removeTag(v, e)} className={SELECT_PARTS.tagRemove}>
            <X className={SELECT_PARTS.tagRemoveIcon} />
          </button>
        )}
      </span>
    );
  };

  const menu = (
    <>
      {table && (
        // column titles above the rows (not options, so outside the listbox)
        <div
          aria-hidden="true"
          {...slot('header', SELECT_PARTS.header, { gridTemplateColumns: gridColumns })}
        >
          {columns.map((c, i) => (
            <span key={c.key ?? i} className={selectHeaderCell(c.align)}>
              {c.title}
            </span>
          ))}
        </div>
      )}
      <ul
        id={listId}
        role="listbox"
        aria-multiselectable={multiple || undefined}
        {...slot('list', SELECT_PARTS.list, { maxHeight: (pos?.maxHeight ?? listHeight) - 2 - (table ? 33 : 0) })}
      >
        {filtered.length === 0 ? (
          <li {...slot('empty', SELECT_PARTS.empty)}>{notFoundContent}</li>
        ) : (
          filtered.flatMap((o, i) => {
            const selected = selectedList.includes(o.value);
            const group = groupOf.get(o);
            const groupTitle = group !== undefined && (i === 0 || groupOf.get(filtered[i - 1]) !== group) && (
              <li key={`group-${i}`} role="presentation" {...slot('group', SELECT_PARTS.group)}>
                {group}
              </li>
            );
            const row = (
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
                {...slot(
                  'option',
                  selectOption({ table, grouped: group !== undefined, disabled: !!o.disabled, selected, active: i === active }),
                  table ? { gridTemplateColumns: gridColumns } : undefined
                )}
              >
                {table ? (
                  columns.map((c, ci) => (
                    <span key={c.key ?? ci} className={selectCell(c.align)}>
                      {cellValue(o, c, i)}
                    </span>
                  ))
                ) : optionRender ? (
                  <span className={SELECT_PARTS.optionContent}>{optionRender(o, { selected, index: i })}</span>
                ) : (
                  <span className={SELECT_PARTS.optionLabel}>{o.label}</span>
                )}
                {selected ? <Check strokeWidth={2.5} className={SELECT_PARTS.check} /> : table && <span />}
              </li>
            );
            return groupTitle ? [groupTitle, row] : row;
          })
        )}
      </ul>
    </>
  );

  return (
    <>
      <div
        {...rest}
        ref={triggerRef}
        {...(searchable ? {} : { id, tabIndex: disabled ? -1 : 0, ...combo, ...nameProps(ariaLabel, ariaLabelledby, labelId), 'aria-disabled': disabled || undefined })}
        onClick={() => (open && !searchable ? close() : (openList(), inputRef.current?.focus()))}
        onKeyDown={onKeyDown}
        {...slot('root', selectRoot({ multiple, size, status, disabled, variant, open }))}
      >
        {multiple && selectedList.map(tag)}

        {searchable ? (
          <span className={selectSearchBox(multiple)}>
            {!multiple && !search && hasValue && <span {...slot('value', SELECT_PARTS.searchValue)}>{labelOf(selectedList[0])}</span>}
            {!search && !hasValue && placeholder && (
              <span {...slot('placeholder', SELECT_PARTS.searchPlaceholder)}>{placeholder}</span>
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
              {...slot('search', selectSearch({ multiple, hasValue, search }))}
            />
          </span>
        ) : hasValue ? (
          <span {...slot('value', SELECT_PARTS.value)}>{labelOf(selectedList[0])}</span>
        ) : (
          <span {...slot('placeholder', SELECT_PARTS.placeholder)}>{placeholder}</span>
        )}

        <span {...slot('arrow', SELECT_PARTS.arrow)}>
          {loading ? <Loader2 className={SELECT_PARTS.spinner} /> : open && searchable ? <Search /> : <ChevronDown />}
        </span>
        {allowClear && hasValue && !disabled && (
          <button
            type="button"
            aria-label={locale.clear}
            onClick={clear}
            {...slot('clear', SELECT_PARTS.clear)}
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
            {...slot(
              'popup',
              SELECT_PARTS.popup,
              { position: 'fixed', left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }
            )}
          >
            {popupRender ? popupRender(menu) : menu}
          </div>,
          document.body
        )}
    </>
  );
}
