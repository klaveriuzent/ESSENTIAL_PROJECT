import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Loader2, WandSparkles, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import Button from '../Button/Button.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { FIELD_SIZES, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { parseQuery } from '@klaveriuzent/essential-ui-core/SmartFilter/smartFilterUtils.js';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Loader2, WandSparkles, X };

const DEFAULT_LOCALE = {
  placeholder: 'Describe what you are looking for, e.g. "orders over 100m this month, pending"',
  understood: 'Understood as',
  search: 'Search',
  apply: 'Apply',
  examples: 'Try',
  nothing: 'No filters recognized; the text will be searched as typed.',
  reading: 'Reading…',
  parseError: 'The custom reading failed; showing the built-in one.',
  remove: 'Remove',
  ariaLabel: 'Smart filter',
  ops: {
    contains: 'contains',
    notContains: "doesn't contain",
    eq: '=',
    startsWith: 'starts with',
    ne: '≠',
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

/** Chip text of one filter: "Amount > 100,000,000", "Date 1 Dec 2026 – 31 Dec 2026", "Status is Pending". */
function describe(filter, field, locale, fmt) {
  const type = field?.type ?? 'text';
  const num = (v) => (typeof v === 'number' ? v.toLocaleString(fmt.numberLocale) : String(v));
  const date = (v) => {
    const d = new Date(`${v}T00:00:00`);
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString(fmt.numberLocale ?? fmt.lang, { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const one = (v) => {
    if (type === 'number') return num(v);
    if (type === 'date') return date(v);
    if (type === 'select') return field.options?.find((o) => o.value === v)?.label ?? String(v);
    return `“${v}”`;
  };
  const value = filter.op === 'between' && Array.isArray(filter.value) ? `${one(filter.value[0])} – ${one(filter.value[1])}` : [].concat(filter.value).map(one).join(', ');
  const op = filter.op === 'between' ? '' : `${locale.ops[filter.op] ?? filter.op} `;
  return `${field?.label ?? filter.field} ${op}${value}`;
}

/**
 * A search box that reads a sentence into filters, e.g. "PO di atas 100 juta bulan ini status
 * menunggu" -> Amount > 100,000,000, Date this month, Status is Pending. The result uses the same
 * { field, op, value } filters as FilterBar, so it can fill a FilterBar and applyFilters.
 *
 * The built-in reading is rule based and runs in the browser (Indonesian and English). For a
 * smarter reading, pass `parse`: an async function of yours (e.g. calling a language model through
 * your own server) returning { filters, search?, parts? }. The component never calls a service itself.
 *
 * @param {object[]} fields          FilterBar field definitions; fields / options may add `synonyms`,
 *                                   one field per type may set `smartDefault` for unnamed values
 * @param {(result: { filters, search, text }) => void} onApply   Enter or the Apply button
 * @param {(text, ctx: { fields, now, builtIn }) => Promise<{ filters, search?, parts? }>} parse
 * @param {number} parseDelay        ms of typing pause before `parse` runs (default 600)
 * @param {string[]} examples        sentences shown as clickable chips while the box is empty
 * @param {string} value / defaultValue / onChange(text)   the typed text
 * @param {Date} now                 "today" for relative dates (default: now)
 * @param {'id'|'en'} lang           number words; default: guessed from the text ("M" = miliar in id)
 * @param {string[]} stopWords       extra words to ignore, e.g. ['po', 'pesanan']
 * @param {(filter, { field, text }) => ReactNode} chipRender   own content of a recognized-filter chip (× stays)
 * @param {object} classNames / styles   class / style per part: root, field, input, clear, preview, sentence,
 *                                   mark, chips, chip, examples, example (parts carry data-slot="smart-filter-<part>")
 * Defaults for every SmartFilter can come from <ConfigProvider components={{ SmartFilter: {...} }}>; its size /
 * disabled / variant rank below a surrounding Form.
 */
export default function SmartFilter(props) {
  const {
    fields = [],
    onApply,
    parse,
    parseDelay = 600,
    examples,
    value: valueProp,
    defaultValue = '',
    onChange,
    now,
    lang,
    stopWords,
    placeholder,
    chipRender,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    size: _size,
    disabled: _disabled,
    variant: _variant,
    ...rest // id, data-* reach the root element
  } = useComponentProps('SmartFilter', props);
  const slot = slots('smart-filter', { className, style, classNames, styles });
  const { Loader2, WandSparkles, X } = useIcons(ICONS);
  const locale = useComponentLocale('SmartFilter', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const preset = useFieldPreset('SmartFilter');
  const { size, disabled, variant } = useFieldProps({ size: props.size, disabled: props.disabled, variant: props.variant, preset });
  const s = FIELD_SIZES[size];
  const [text, setTextState] = useControlled(valueProp, defaultValue);
  const [dropped, setDropped] = useState(() => new Set()); // filter indexes removed from the preview
  const [custom, setCustom] = useState(null); // { text, result } from `parse`
  const [reading, setReading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [hot, setHot] = useState(null); // filter index under the pointer (chip <-> sentence)
  const previewId = useId();
  const [mountedAt] = useState(() => new Date()); // "today" when no `now` is given
  const latest = useRef(0);

  const byKey = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, f])), [fields]);
  const builtIn = useMemo(() => parseQuery(text, fields, { now: now ?? mountedAt, lang, stopWords }), [text, fields, now, mountedAt, lang, stopWords]);
  const result = custom && custom.text === text ? { parts: [{ text }], search: '', ...custom.result } : builtIn;
  const filters = (result.filters ?? []).filter((f) => byKey[f.field]);
  const kept = filters.filter((_, i) => !dropped.has(i));

  const setText = (t) => {
    setTextState(t);
    setDropped(new Set());
    setFailed(false);
    onChange?.(t);
  };

  // the app's own reader, after a pause in typing; a newer text cancels an older answer
  useEffect(() => {
    if (!parse || !text.trim()) return undefined;
    const ticket = ++latest.current;
    const timer = setTimeout(async () => {
      setReading(true);
      try {
        const res = await parse(text, { fields, now: now ?? new Date(), builtIn });
        if (ticket === latest.current && res) setCustom({ text, result: res });
      } catch {
        if (ticket === latest.current) setFailed(true);
      } finally {
        if (ticket === latest.current) setReading(false);
      }
    }, parseDelay);
    return () => clearTimeout(timer);
    // builtIn follows text; leaving it out avoids a second run for the same text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, parse, parseDelay, fields, now]);

  const apply = () => {
    if (disabled) return;
    onApply?.({ filters: kept, search: result.search ?? '', text });
  };

  // part classes once per render, not per chip
  const markBase = 'rounded px-0.5 text-ink underline decoration-primary/60 decoration-2 underline-offset-4 transition-colors dark:text-ink-dark';
  const markClass = { on: slot.cls('mark', cx(markBase, 'bg-primary/20')), off: slot.cls('mark', cx(markBase, 'bg-primary/[0.08]')) };
  const markStyle = slot.sty('mark');
  const chipBase = 'inline-flex items-center gap-1 rounded-full border py-0.5 pr-1 pl-2.5 text-xs transition-colors';
  const chipClass = {
    on: slot.cls('chip', cx(chipBase, 'border-primary bg-primary/15 text-ink dark:text-ink-dark')),
    off: slot.cls('chip', cx(chipBase, 'border-primary/30 bg-primary/[0.06] text-ink/85 dark:text-ink-dark/85')),
  };
  const chipStyle = slot.sty('chip');
  const exampleProps = slot(
    'example',
    'cursor-pointer rounded-full border border-line bg-surface px-2.5 py-0.5 text-ink/75 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/75 dark:hover:text-primary-light'
  );
  const hasText = text.trim().length > 0;

  const search = result.search ?? '';

  return (
    <div {...rest} {...slot('root', 'w-full')}>
      <div {...slot('field', cx(fieldBox({ disabled, variant }), 'flex items-center gap-2', s.h === 'h-6' ? 'h-8' : s.h === 'h-10' ? 'h-11' : 'h-10', 'pr-1 pl-3'))}>
        <WandSparkles className="size-4 shrink-0 text-primary dark:text-primary-light" aria-hidden="true" />
        <input
          type="text"
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              apply();
            } else if (e.key === 'Escape' && text) setText('');
          }}
          placeholder={placeholder ?? locale.placeholder}
          aria-label={ariaLabel ?? locale.ariaLabel}
          aria-describedby={hasText ? previewId : undefined}
          spellCheck={false}
          autoComplete="off"
          {...slot('input', cx('h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/65 disabled:cursor-not-allowed dark:placeholder:text-ink-dark/65', s.text))}
        />
        {reading && <Loader2 className="size-4 shrink-0 animate-spin text-ink/65 dark:text-ink-dark/65" aria-label={locale.reading} />}
        {hasText && !disabled && (
          <button
            type="button"
            aria-label={locale.remove}
            onClick={() => setText('')}
            {...slot('clear', 'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark')}
          >
            <X className="size-3.5" />
          </button>
        )}
        <Button type="primary" size={size === 'large' ? 'middle' : 'small'} disabled={disabled || !hasText} onClick={apply}>
          {locale.apply}
        </Button>
      </div>

      {hasText ? (
        <div id={previewId} {...slot('preview', 'mt-2 space-y-1.5 text-sm')} aria-live="polite">
          {/* the sentence with the recognized pieces marked; hovering one lights up its chip */}
          <p {...slot('sentence', 'text-ink/70 dark:text-ink-dark/70')}>
            {(result.parts ?? [{ text }]).map((p, i) =>
              p.filter === undefined || dropped.has(p.filter) ? (
                <span key={i}>{p.text}</span>
              ) : (
                <mark
                  key={i}
                  onPointerEnter={() => setHot(p.filter)}
                  onPointerLeave={() => setHot(null)}
                  data-slot="smart-filter-mark"
                  className={hot === p.filter ? markClass.on : markClass.off}
                  style={markStyle}
                >
                  {p.text}
                </mark>
              )
            )}
          </p>
          <div {...slot('chips', 'flex flex-wrap items-center gap-1.5')}>
            <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.understood}:</span>
            {filters.map((f, i) =>
              dropped.has(i) ? null : (
                <span
                  key={i}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  data-slot="smart-filter-chip"
                  className={hot === i ? chipClass.on : chipClass.off}
                  style={chipStyle}
                >
                  {chipRender ? chipRender(f, { field: byKey[f.field], text: describe(f, byKey[f.field], locale, fmt) }) : describe(f, byKey[f.field], locale, fmt)}
                  <button
                    type="button"
                    aria-label={`${locale.remove}: ${describe(f, byKey[f.field], locale, fmt)}`}
                    onClick={() => setDropped((d) => new Set(d).add(i))}
                    className="flex size-4 cursor-pointer items-center justify-center rounded-full text-ink/65 hover:bg-black/10 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/15 dark:hover:text-ink-dark"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              )
            )}
            {search && (
              <span className="inline-flex items-center rounded-full border border-dashed border-line px-2.5 py-0.5 text-xs text-ink/70 dark:border-line-dark dark:text-ink-dark/70">
                {locale.search}: “{search}”
              </span>
            )}
            {kept.length === 0 && !search && <span className="text-xs text-ink/65 dark:text-ink-dark/65">{locale.nothing}</span>}
          </div>
          {failed && <p className="text-xs text-amber-700 dark:text-warning">{locale.parseError}</p>}
        </div>
      ) : (
        examples?.length > 0 && (
          <div {...slot('examples', 'mt-2 flex flex-wrap items-center gap-1.5 text-xs')}>
            <span className="text-ink/65 dark:text-ink-dark/65">{locale.examples}:</span>
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={disabled}
                onClick={() => setText(ex)}
                {...exampleProps}
              >
                {ex}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}
