import { useState } from 'react';
import { Bookmark, ChevronDown, ChevronLeft, Plus, Search, Trash2, X } from '../../lib/icons.jsx';
import { useIcons } from '../ConfigProvider/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.jsx';
import Checkbox from '../Checkbox/Checkbox.jsx';
import DatePicker from '../DatePicker/DatePicker.jsx';
import { useControlled } from '../Form/context.js';
import Input from '../Input/Input.jsx';
import InputNumber from '../InputNumber/InputNumber.jsx';
import { FloatingTrigger } from '../Popover/Popover.jsx';
import Select from '../Select/Select.jsx';
import { describeValue, isComplete, operatorsOf } from '@klaveriuzent/essential-ui-core/FilterBar/filters.js';
import { useComponentLocale } from '../ConfigProvider/context.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Bookmark, ChevronDown, ChevronLeft, Plus, Search, Trash2, X };

const DEFAULT_LOCALE = {
  search: 'Search…',
  addFilter: 'Filter',
  clearAll: 'Clear all',
  apply: 'Apply',
  remove: 'Remove',
  back: 'Back',
  value: 'Value',
  from: 'From',
  to: 'To',
  searchOptions: 'Search options',
  saved: 'Saved filters',
  noSaved: 'No saved filters yet',
  saveCurrent: 'Save current filters',
  savePlaceholder: 'Name, e.g. My pending requests',
  save: 'Save',
  ops: {
    contains: 'contains',
    notContains: "doesn't contain",
    eq: 'is',
    startsWith: 'starts with',
    ne: 'is not',
    gt: '>',
    gte: '≥',
    lt: '<',
    lte: '≤',
    between: 'between',
    in: 'is',
    notIn: 'is not',
    on: 'on',
    before: 'before',
    after: 'after',
  },
};
const NUMBER_SYMBOLS = { eq: '=', ne: '≠' };

const panelClass = 'rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark';

/** Opens a panel under its child on click; the panel gets `close` to shut itself. */
function Pop({ open, onOpenChange, children, panel, placement = 'bottomLeft', popupClass = panelClass }) {
  return (
    <FloatingTrigger trigger="click" placement={placement} open={open} onOpenChange={onOpenChange} arrow={false} role="dialog" zIndex={1030} popup={open ? panel : null} panelClassName={popupClass}>
      {children}
    </FloatingTrigger>
  );
}

const emptyValue = (field, op) => (op === 'between' ? [null, null] : field.type === 'select' ? [] : field.type === 'number' ? null : '');

/** Operator + value form of one filter. */
function Editor({ field, initial, onApply, onRemove, onBack, locale, opLabel }) {
  const { ChevronLeft, Search, Trash2 } = useIcons(ICONS);
  const ops = operatorsOf(field);
  const [op, setOp] = useState(initial?.op ?? ops[0]);
  const [value, setValue] = useState(initial?.value ?? emptyValue(field, initial?.op ?? ops[0]));
  const [optionQuery, setOptionQuery] = useState('');
  const draft = { field: field.key, op, value };
  const ok = isComplete(draft);
  const apply = () => ok && onApply(draft);
  const onEnter = (e) => e.key === 'Enter' && (e.preventDefault(), apply());

  const changeOp = (next) => {
    // keep the value when its shape fits the new operator
    if ((next === 'between') !== (op === 'between')) setValue(emptyValue(field, next));
    setOp(next);
  };

  let input;
  const type = field.type ?? 'text';
  if (type === 'select') {
    const options = (field.options ?? []).filter((o) => !optionQuery || String(o.label).toLowerCase().includes(optionQuery.toLowerCase()));
    input = (
      <>
        {(field.options?.length ?? 0) > 7 && <Input size="small" allowClear prefix={<Search className="size-3.5" />} placeholder={locale.searchOptions} value={optionQuery} onChange={(e) => setOptionQuery(e.target.value)} className="mb-1" />}
        <ul className="-mx-1 max-h-56 overflow-y-auto [scrollbar-width:thin]">
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <li key={String(o.value)}>
                <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-black/5 dark:hover:bg-white/10">
                  <Checkbox checked={on} onChange={(e) => setValue(e.target.checked ? [...value, o.value] : value.filter((v) => v !== o.value))} />
                  <span className="min-w-0 truncate">{o.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </>
    );
  } else if (type === 'number') {
    input =
      op === 'between' ? (
        <div className="flex items-center gap-2">
          <InputNumber size="small" controls={false} placeholder={locale.from} value={value[0]} onChange={(v) => setValue([v, value[1]])} onKeyDown={onEnter} autoFocus />
          <span className="text-ink/65 dark:text-ink-dark/65">–</span>
          <InputNumber size="small" controls={false} placeholder={locale.to} value={value[1]} onChange={(v) => setValue([value[0], v])} onKeyDown={onEnter} />
        </div>
      ) : (
        <InputNumber size="small" controls={false} placeholder={locale.value} value={value} onChange={setValue} onKeyDown={onEnter} autoFocus className="w-full" />
      );
  } else if (type === 'date') {
    input =
      op === 'between' ? (
        <DatePicker.RangePicker size="small" presets value={value[0] ? value : null} onChange={(v) => setValue(v ?? [null, null])} />
      ) : (
        <DatePicker size="small" value={value || null} onChange={(v) => setValue(v ?? '')} />
      );
  } else {
    input = <Input size="small" placeholder={locale.value} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onEnter} autoFocus />;
  }

  return (
    <div className="w-72 max-w-[calc(100vw-1rem)] text-sm">
      <div className="flex items-center gap-1 border-b border-line px-2 py-2 dark:border-line-dark">
        {onBack && (
          <button type="button" aria-label={locale.back} onClick={onBack} className="flex size-6 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4">
            <ChevronLeft />
          </button>
        )}
        <span className={cx('font-semibold', !onBack && 'pl-1')}>{field.label}</span>
        {ops.length > 1 && (
          <Select
            size="small"
            variant="borderless"
            value={op}
            onChange={changeOp}
            options={ops.map((o) => ({ value: o, label: opLabel(field, o) }))}
            popupWidth={160}
            className="w-32 text-ink/70 dark:text-ink-dark/70"
          />
        )}
      </div>
      <div className="p-3">{input}</div>
      <div className="flex items-center gap-2 border-t border-line bg-page/60 px-3 py-2 dark:border-line-dark dark:bg-white/[0.03]">
        {onRemove && (
          <Button size="small" type="text" danger icon={<Trash2 />} onClick={onRemove}>
            {locale.remove}
          </Button>
        )}
        <Button size="small" type="primary" disabled={!ok} onClick={apply} className="ml-auto">
          {locale.apply}
        </Button>
      </div>
    </div>
  );
}

/** One applied filter as a chip: click to edit, × to remove. */
function Chip({ filter, field, onChange, onRemove, locale, opLabel, chipProps, chipRender, popupClass }) {
  const { X } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  return (
    <span {...chipProps}>
      <Pop
        open={open}
        onOpenChange={setOpen}
        popupClass={popupClass}
        panel={
          <Editor
            field={field}
            initial={filter}
            locale={locale}
            opLabel={opLabel}
            onApply={(f) => {
              onChange(f);
              setOpen(false);
            }}
            onRemove={() => {
              setOpen(false);
              onRemove();
            }}
          />
        }
      >
        <button type="button" aria-expanded={open} className="flex max-w-80 cursor-pointer items-center gap-1 pr-1 pl-2.5 transition-colors hover:bg-primary/10 dark:hover:bg-primary/20">
          {chipRender ? (
            chipRender(filter, { field, operator: opLabel(field, filter.op), text: describeValue(filter, field) })
          ) : (
            <>
              <span className="text-ink/65 dark:text-ink-dark/65">{field.label}</span>
              <span className="text-ink/65 dark:text-ink-dark/65">{opLabel(field, filter.op)}</span>
              <span className="truncate font-medium text-primary-strong dark:text-primary-light">{describeValue(filter, field)}</span>
            </>
          )}
        </button>
      </Pop>
      <button
        type="button"
        aria-label={`${locale.remove} ${field.label}`}
        onClick={onRemove}
        className="flex w-7 cursor-pointer items-center justify-center text-ink/65 transition-colors hover:bg-primary/10 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-primary/20 dark:hover:text-ink-dark [&_svg]:size-3.5"
      >
        <X />
      </button>
    </span>
  );
}

/** "+ Filter": pick a field, then fill in its editor. */
function AddFilter({ fields, onAdd, locale, opLabel, addProps, popupClass }) {
  const { Plus } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const [field, setField] = useState(null);
  const toggle = (v) => {
    setOpen(v);
    if (!v) setField(null);
  };
  const panel = field ? (
    <Editor
      key={field.key}
      field={field}
      locale={locale}
      opLabel={opLabel}
      onBack={() => setField(null)}
      onApply={(f) => {
        onAdd(f);
        toggle(false);
      }}
    />
  ) : (
    <ul className="max-h-72 w-56 overflow-y-auto py-1 text-sm [scrollbar-width:thin]">
      {fields.map((f) => (
        <li key={f.key}>
          <button type="button" onClick={() => setField(f)} className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10 [&_svg]:size-4 [&_svg]:text-ink/45 dark:[&_svg]:text-ink-dark/45">
            {f.icon}
            {f.label}
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <Pop open={open} onOpenChange={toggle} panel={panel} popupClass={popupClass}>
      <button type="button" aria-expanded={open} {...addProps}>
        <Plus />
        {locale.addFilter}
      </button>
    </Pop>
  );
}

/** Saved filter sets: apply, delete, or save the current filters under a name. */
function SavedFilters({ saved, current, onApply, onSave, onDelete, locale, savedProps, popupClass }) {
  const { Bookmark, ChevronDown, Trash2 } = useIcons(ICONS);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const save = () => {
    if (!name.trim() || !current.length) return;
    onSave(name.trim(), current);
    setName('');
  };
  const panel = (
    <div className="w-72 max-w-[calc(100vw-1rem)] text-sm">
      <div className="border-b border-line px-3 py-2 text-xs font-medium tracking-wide text-ink/65 uppercase dark:border-line-dark dark:text-ink-dark/65">{locale.saved}</div>
      {saved.length ? (
        <ul className="max-h-60 overflow-y-auto py-1 [scrollbar-width:thin]">
          {saved.map((s) => {
            const on = same(s.value, current);
            return (
              <li key={s.key} className="group/saved flex items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    onApply(s.value);
                    setOpen(false);
                  }}
                  className={cx('flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10', on && 'font-medium text-primary dark:text-primary-light')}
                >
                  <Bookmark className={cx('size-3.5 shrink-0', on ? 'fill-current' : 'text-ink/65 dark:text-ink-dark/65')} />
                  <span className="truncate">{s.label}</span>
                  <span className="ml-auto shrink-0 text-xs font-normal text-ink/65 dark:text-ink-dark/65">{s.value.length}</span>
                </button>
                {onDelete && (
                  <button
                    type="button"
                    aria-label={`${locale.remove} ${s.label}`}
                    onClick={() => onDelete(s.key)}
                    className="flex w-9 shrink-0 cursor-pointer items-center justify-center text-ink/65 opacity-0 transition hover:bg-danger/10 hover:text-danger group-hover/saved:opacity-100 focus-visible:opacity-100 dark:text-ink-dark/65 dark:hover:text-danger-light [@media(hover:none)]:opacity-100 [&_svg]:size-3.5"
                  >
                    <Trash2 />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-3 py-3 text-ink/65 dark:text-ink-dark/65">{locale.noSaved}</p>
      )}
      {onSave && (
        <div className="border-t border-line p-3 dark:border-line-dark">
          <div className="mb-1.5 text-xs font-medium text-ink/65 dark:text-ink-dark/65">{locale.saveCurrent}</div>
          <div className="flex gap-2">
            <Input size="small" value={name} disabled={!current.length} placeholder={locale.savePlaceholder} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
            <Button size="small" disabled={!name.trim() || !current.length} onClick={save}>
              {locale.save}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
  return (
    <Pop open={open} onOpenChange={setOpen} panel={panel} placement="bottomRight" popupClass={popupClass}>
      <button type="button" aria-expanded={open} {...savedProps}>
        <Bookmark />
        {locale.saved}
        <ChevronDown className="!size-3.5 opacity-60" />
      </button>
    </Pop>
  );
}

/**
 * A filter row for list pages: a search box, filters shown as chips ("Status is Pending, Approved"), a "+ Filter"
 * button that picks a field then its condition, and saved filter sets. Filter rows with applyFilters(rows, filters,
 * fields, search) or send the filters to the server.
 *
 * @param {{key, label, type?: 'text'|'number'|'select'|'date', options?, dataIndex?, getValue?, operators?, icon?, searchable?}[]} fields
 * @param {{field, op, value}[]} value / defaultValue    the filters
 * @param {(filters) => void} onChange
 * @param {boolean|{placeholder?}} search          a search box on the left (default true)
 * @param {string} searchValue / defaultSearchValue
 * @param {(text) => void} onSearch                      on every keystroke
 * @param {{key, label, value}[]} savedFilters           shows the saved filters menu
 * @param {(label, filters) => void} onSaveFilter        lets the user save the current filters
 * @param {(key) => void} onDeleteSavedFilter
 * @param {React.ReactNode} extra                        content on the right, e.g. the result count
 * @param {object} locale                                texts, incl. ops labels
 * @param {(filter, { field, operator, text }) => ReactNode} chipRender   own content of a chip; clicking it still
 *                                                       opens the editor and × still removes the filter
 * @param {object} classNames / styles   class / style per part: root, search, chip, add, clear, actions, saved,
 *                                       popup (class only) (parts carry data-slot="filter-bar-<part>")
 * Defaults for every FilterBar can come from <ConfigProvider components={{ FilterBar: {...} }}>.
 */
export default function FilterBar(props) {
  const {
    fields = [],
    value: valueProp,
    defaultValue = [],
    onChange,
    search = true,
    searchValue: searchProp,
    defaultSearchValue = '',
    onSearch,
    savedFilters,
    onSaveFilter,
    onDeleteSavedFilter,
    extra,
    chipRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('FilterBar', props);
  const slot = slots('filter-bar', { className, style, classNames, styles });
  const { Search } = useIcons(ICONS);
  const locale = useComponentLocale('FilterBar', DEFAULT_LOCALE, localeProp);
  const [filters, setFilters] = useControlled(valueProp, defaultValue);
  const [text, setText] = useControlled(searchProp, defaultSearchValue);
  const list = filters ?? [];
  const byKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const opLabel = (field, op) => ((field.type ?? 'text') === 'number' && NUMBER_SYMBOLS[op]) || locale.ops[op] || op;

  const change = (next) => {
    setFilters(next);
    onChange?.(next);
  };
  const searchOpts = typeof search === 'object' ? search : {};
  // part props once per render, not per chip
  const popupClass = slot.cls('popup', panelClass);
  const chipProps = slot('chip', 'inline-flex h-8 items-stretch overflow-hidden rounded-md border border-primary/30 bg-primary/[0.06] text-sm dark:border-primary/40 dark:bg-primary/15');
  const addProps = slot(
    'add',
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-line px-2.5 text-sm text-ink/70 transition-colors hover:border-primary hover:text-primary dark:border-white/20 dark:text-ink-dark/70 dark:hover:border-primary-light dark:hover:text-primary-light [&_svg]:size-4'
  );
  const savedProps = slot(
    'saved',
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm text-ink/70 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/70 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4'
  );

  return (
    <div {...rest} {...slot('root', 'flex flex-wrap items-center gap-2')}>
      {search && (
        <Input
          allowClear
          prefix={<Search className="size-4 text-ink/65 dark:text-ink-dark/65" />}
          placeholder={searchOpts.placeholder ?? locale.search}
          value={text ?? ''}
          onChange={(e) => {
            setText(e.target.value);
            onSearch?.(e.target.value);
          }}
          className={slot.cls('search', 'w-full sm:w-60')}
          style={slot.sty('search')}
        />
      )}
      {list.map((f, i) =>
        byKey[f.field] ? (
          <Chip
            key={`${f.field}-${i}`}
            filter={f}
            field={byKey[f.field]}
            locale={locale}
            opLabel={opLabel}
            chipProps={chipProps}
            chipRender={chipRender}
            popupClass={popupClass}
            onChange={(next) => change(list.map((x, j) => (j === i ? next : x)))}
            onRemove={() => change(list.filter((_, j) => j !== i))}
          />
        ) : null
      )}
      <AddFilter fields={fields} locale={locale} opLabel={opLabel} onAdd={(f) => change([...list, f])} addProps={addProps} popupClass={popupClass} />
      {list.length > 0 && (
        <button
          type="button"
          onClick={() => change([])}
          {...slot('clear', 'h-8 cursor-pointer rounded-md px-2 text-sm text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark')}
        >
          {locale.clearAll}
        </button>
      )}
      {(savedFilters || extra) && (
        <div {...slot('actions', 'ml-auto flex items-center gap-2')}>
          {extra && <span className="text-sm text-ink/65 dark:text-ink-dark/65">{extra}</span>}
          {savedFilters && (
            <SavedFilters saved={savedFilters} current={list} onApply={change} onSave={onSaveFilter} onDelete={onDeleteSavedFilter} locale={locale} savedProps={savedProps} popupClass={popupClass} />
          )}

        </div>
      )}
    </div>
  );
}
