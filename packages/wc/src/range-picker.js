/*
 * <eui-range-picker>: DatePicker.RangePicker as a custom element: two typed inputs and a two-month
 * calendar with quick ranges.
 *   <eui-range-picker name="period" value='["2026-01-01","2026-01-31"]' presets></eui-range-picker>
 *   <eui-range-picker presets='["today","last7Days","thisMonth"]' min="2026-01-01"></eui-range-picker>
 * The value is [start, end] as 'YYYY-MM-DD' strings, or null, like in React: the `value` property, or
 * a JSON attribute; `default-value` for the first value. A pick updates the `value` property and
 * fires `change`; setting the `value` attribute again later takes over.
 * presets: true (the attribute alone) = the common ranges, or a list of built-in names ('today',
 * 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth',
 * 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') and own { label, value: [start, end] }
 * (value may also be a function of today, from JS).
 * placeholder: JSON ["Start", "End"].
 * Events:
 *   change       detail { value: [string, string] | null, dateStrings: [string, string] }, as React's onChange
 *   open-change  detail { open: boolean }
 *   input        the native event of the text inputs, while typing
 * Forms: with `name`, two visually hidden inputs with that same name carry the start and then the end
 * date, so a native post sends name=START&name=END (bind to a string[] / List<string>, or use
 * name="period[]" in PHP); both are empty when there is no range. `required` blocks submitting while
 * empty; `form` and `disabled` pass through.
 * Keys, like React: ArrowDown / Enter open; arrows move the keyboard day; PageUp / PageDown change the
 * month (Shift: the year); Enter picks the day (the first pick moves to the end input); Esc closes and
 * undoes the typing; Tab from the end input (or Shift+Tab) keeps valid typed dates and closes.
 * Content: slot="footer" (or renderExtraFooter) adds content under the months; cellRender draws a day.
 * Parts (data-slot="range-picker-<part>"): root, input, separator, suffix, clear, popup, presets,
 * preset, panel, header, body, weekday, cell, extra, footer. popup-class-name / popup-style alias popup.
 * Texts: the RangePicker locale and the `locale` prop. Presets: configure({ components: { 'DatePicker.RangePicker': {...} } }).
 */
import { RANGE_PICKER_PARTS, pickerNav, pickerRoot, pickerSuffix, popupPlacement, rangeBand, rangeCell, rangePanel, rangePreset } from '@klaveriuzent/essential-ui-core/recipes/date-picker.js';
import { DEFAULT_PRESETS, addDays, addMonths, isPreset, monthGrid, orderRange, parseISO, presetRange, startOfToday, toISO } from '@klaveriuzent/essential-ui-core/DatePicker/dates.js';
import { Calendar, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CircleX } from '@klaveriuzent/essential-ui-core/icons.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { EuiElement } from './base.js';
import { h, setAttrs, svgIcon } from './dom.js';
import { formProxy, headerButton, placeUnder, popupListeners, putContent, syncProxy, withPopupAlias } from './date-picker.js';

/** @param {Date} d */
const firstOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
/** @param {string} a @param {string} b */
const daysBetween = (a, b) => Math.round((Number(parseISO(b)) - Number(parseISO(a))) / 864e5) + 1;

/**
 * @typedef {{ out: HTMLElement, day: HTMLElement, band: HTMLElement, btn: HTMLElement, nodes: Node[] }} DaySlot
 * @typedef {{ panel: HTMLElement, header: HTMLElement, title: HTMLElement, navs: HTMLElement[], body: HTMLElement, weekdays: HTMLElement[], slots: DaySlot[], days: Date[] }} MonthBox
 */

export class EuiRangePicker extends EuiElement {
  static part = 'range-picker';
  static preset = 'DatePicker.RangePicker';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    value: { type: 'json', tsType: '[string, string] | null' },
    defaultValue: { type: 'json', attribute: 'default-value', tsType: '[string, string] | null' },
    presets: {
      type: 'json',
      tsType: 'boolean | (string | { label: string, value: [string, string] | ((today: Date) => [string | Date, string | Date]) })[]',
    },
    min: { type: 'string' },
    max: { type: 'string' },
    allowClear: { type: 'boolean', attribute: 'allow-clear', default: true },
    placeholder: { type: 'json', tsType: '[string, string]' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    status: { type: 'string', tsType: "'error' | 'warning' | ''" },
    disabled: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'outlined' | 'filled' | 'borderless' | 'underlined'" },
    popupClassName: { type: 'string', attribute: 'popup-class-name' },
    popupStyle: { type: 'json', attribute: 'popup-style', tsType: 'Record<string, string | number>' },
    locale: { type: 'json', tsType: 'Record<string, any>' },
    cellRender: {
      type: 'json',
      attribute: false,
      tsType:
        "(date: string, info: { date: Date, type: 'date', today: boolean, selected: boolean, disabled: boolean, inRange: boolean, start: boolean, end: boolean }) => Node | string | number | null | undefined",
    },
    renderExtraFooter: { type: 'json', attribute: false, tsType: '() => Node | string | number | null | undefined' },
    name: { type: 'string' },
    required: { type: 'boolean', default: false },
    form: { type: 'string' },
    label: { type: 'string', attribute: 'aria-label' },
  };

  constructor() {
    super();
    this._open = false;
    this._active = 0;
    /** @type {[string, string]} */
    this._texts = ['', ''];
    /** @type {string | null} the first picked day, while waiting for the second */
    this._draft = null;
    /** @type {string | [string, string] | null} day (or preset range) under the pointer */
    this._hover = null;
    this._cursor = startOfToday();
    this._view = firstOfMonth(this._cursor);
    /** @type {string | undefined} */
    this._seen = undefined;
    /** @type {{ top: number, left: number } | null} */
    this._pos = null;
    /** @type {Node[]} */
    this._extraNodes = [];
    /** @type {HTMLElement[]} */
    this._presetButtons = [];
    /** @type {any[]} */
    this._presetList = [];
  }

  /**
   * @param {string} name
   * @param {string | null} [old]
   * @param {string | null} [next]
   */
  attributeChangedCallback(name, old, next) {
    if (name === 'value' && !this._internal && old !== next) delete this._own.value;
    super.attributeChangedCallback(name);
  }

  connected() {
    if (this._seen === undefined) {
      const v = this._current();
      this._cursor = parseISO(v?.[0]) ?? startOfToday();
      this._view = firstOfMonth(this._cursor);
    }
  }

  disconnected() {
    this._close(false);
  }

  /** @returns {[string, string] | null} */
  _current() {
    const p = this.props;
    const v = p.value !== undefined ? p.value : p.defaultValue;
    return Array.isArray(v) && v[0] && v[1] ? [String(v[0]), String(v[1])] : null;
  }

  /** @param {string} iso */
  _allowed(iso) {
    const { min, max } = this.props;
    return (!min || iso >= min) && (!max || iso <= max);
  }

  /** @param {[string, string] | null} range */
  _change(range) {
    const next = range && range[0] && range[1] ? /** @type {[string, string]} */ ([range[0], range[1]]) : null;
    this._own.value = next;
    this.requestUpdate();
    this.emit('change', { value: next, dateStrings: next ? [...next] : ['', ''] });
  }

  /** @param {Date} d */
  _showMonthOf(d) {
    const v = this._view;
    if (d < v) this._view = firstOfMonth(d);
    else if (d >= addMonths(v, 2)) this._view = firstOfMonth(addMonths(d, -1));
  }

  /** @param {number} which */
  _openPanel(which) {
    this._active = which;
    this.requestUpdate();
    if (this.props.disabled || this._open) return;
    const value = this._current();
    const start = parseISO(value?.[which]) ?? parseISO(value?.[0]) ?? startOfToday();
    this._cursor = start;
    this._view = firstOfMonth(which === 1 && value ? addMonths(start, -1) : start);
    this._draft = null;
    this._hover = null;
    this._pos = null;
    this._open = true;
    this._off = popupListeners({
      inside: (t) => t instanceof Node && (!!this._root?.contains(t) || !!this._popup?.contains(t)),
      popup: () => this._popup ?? null,
      onOutside: () => this._finish(),
      onMove: () => this.requestUpdate(),
    });
    this.emit('open-change', { open: true });
  }

  /** @param {boolean} [notify] */
  _close(notify = true) {
    this._draft = null;
    this._hover = null;
    if (!this._open) return;
    this._open = false;
    this._off?.();
    this._off = undefined;
    this.slotTarget('footer', null);
    this._popup?.remove();
    this._popup = undefined;
    this._extraNodes = [];
    this._presetButtons = [];
    this.requestUpdate();
    if (notify) this.emit('open-change', { open: false });
  }

  /** Keep typed dates when both are valid and allowed; otherwise go back to the value. */
  _applyTexts() {
    const [a, b] = this._texts;
    const value = this._current();
    if (a === '' && b === '') {
      if (value) this._change(null);
    } else if (parseISO(a) && parseISO(b) && this._allowed(a) && this._allowed(b)) {
      const next = orderRange(a, b);
      if (next[0] !== value?.[0] || next[1] !== value?.[1]) this._change(next);
      else this._texts = next;
    } else this._texts = [value?.[0] ?? '', value?.[1] ?? ''];
    this.requestUpdate();
  }

  _finish() {
    this._close();
    this._applyTexts();
  }

  /** @param {[string, string]} range */
  _commit(range) {
    this._change(range);
    this._texts = [range[0], range[1]];
    this._close();
  }

  /** @param {Date} d */
  _pick(d) {
    const iso = toISO(d);
    if (!this._allowed(iso)) return;
    this._cursor = d;
    const value = this._current();
    if (this._draft) this._commit(orderRange(this._draft, iso));
    else if (this._active === 1 && value) this._commit(orderRange(value[0], iso)); // changing only the end
    else {
      this._draft = iso;
      this._texts = [iso, ''];
      this._active = 1;
      this.requestUpdate();
    }
  }

  /** @param {number} which */
  _onText(which) {
    const t = this._inputs?.[which].value ?? '';
    this._texts = which === 0 ? [t, this._texts[1]] : [this._texts[0], t];
    const d = parseISO(t);
    if (d) {
      this._cursor = d;
      this._showMonthOf(d);
    }
    if (!this._open) this._openPanel(which);
    else this.requestUpdate();
  }

  /**
   * @param {number} which
   * @param {KeyboardEvent} e
   */
  _onKeyDown(which, e) {
    if (!this._open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        this._openPanel(which);
      }
      return;
    }
    const moves = /** @type {Record<string, number>} */ ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 });
    if (moves[e.key]) {
      e.preventDefault();
      const d = addDays(this._cursor, moves[e.key]);
      this._cursor = d;
      this._hover = toISO(d);
      this._showMonthOf(d);
      this.requestUpdate();
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const d = addMonths(this._cursor, (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1));
      this._cursor = d;
      this._showMonthOf(d);
      this.requestUpdate();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const [a, b] = this._texts;
      const value = this._current();
      if (parseISO(a) && parseISO(b) && (a !== value?.[0] || b !== value?.[1])) this._finish();
      else {
        const toEnd = !this._draft && !(this._active === 1 && value);
        this._pick(this._cursor);
        if (toEnd) this._inputs?.[1].focus();
      }
    } else if (e.key === 'Escape') {
      this._close();
      const value = this._current();
      this._texts = [value?.[0] ?? '', value?.[1] ?? ''];
      this.requestUpdate();
    } else if (e.key === 'Tab' && (which === 1 || e.shiftKey)) {
      this._finish();
    }
  }

  _build() {
    const root = h('span', {
      on: {
        mousedown: (e) => {
          // a press on the box (not on an input) opens the panel on the active input
          const t = /** @type {Element} */ (e.target);
          if (t.tagName !== 'INPUT' && !t.closest('button')) {
            e.preventDefault();
            this._inputs?.[this._active].focus();
            this._openPanel(this._active);
          }
        },
        click: (e) => {
          const t = /** @type {Element} */ (e.target);
          if (t.tagName === 'INPUT' && this._inputs?.includes(/** @type {HTMLInputElement} */ (t))) this._openPanel(t === this._inputs[1] ? 1 : 0);
        },
      },
    });
    this._root = root;
    /** @param {number} which */
    const input = (which) =>
      /** @type {HTMLInputElement} */ (
        h('input', {
          attrs: { autocomplete: 'off', role: 'combobox', 'aria-haspopup': 'dialog' },
          on: {
            focus: () => {
              if (this._active !== which) {
                this._active = which;
                this.requestUpdate();
              }
            },
            input: () => this._onText(which),
            keydown: (e) => this._onKeyDown(which, /** @type {KeyboardEvent} */ (e)),
            blur: () => !this._open && this._applyTexts(),
            change: (e) => e.stopPropagation(),
          },
        })
      );
    this._inputs = [input(0), input(1)];
    this._boxes = [h('span', { className: RANGE_PICKER_PARTS.inputBox }, [this._inputs[0]]), h('span', { className: RANGE_PICKER_PARTS.inputBox }, [this._inputs[1]])];
    this._bars = [h('span', { className: RANGE_PICKER_PARTS.activeBar, attrs: { 'aria-hidden': 'true' } }), h('span', { className: RANGE_PICKER_PARTS.activeBar, attrs: { 'aria-hidden': 'true' } })];
    this._separator = h('span', { attrs: { 'aria-hidden': 'true' }, text: '→' });
    this._suffix = svgIcon(Calendar);
    this._clear = h(
      'button',
      {
        attrs: { type: 'button' },
        on: {
          mousedown: (e) => e.preventDefault(),
          click: (e) => {
            e.stopPropagation();
            this._change(null);
            this._texts = ['', ''];
            this._close();
          },
        },
      },
      [svgIcon(CircleX)]
    );
    this._proxies = [formProxy(() => this._inputs?.[0]), formProxy(() => this._inputs?.[0])];
    root.append(this._boxes[0], this._separator, this._boxes[1], this._suffix, this._proxies[0], this._proxies[1]);
    this.own(root);
  }

  /** @param {Record<string, any>} p */
  render(p) {
    if (!this._root) this._build();
    const value = this._current();
    const key = value ? value.join('|') : '';
    if (key !== this._seen) {
      this._seen = key;
      this._texts = [value?.[0] ?? '', value?.[1] ?? ''];
    }
    const texts = this.texts('RangePicker', p.locale);
    const part = this.parts(withPopupAlias(p));
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const root = /** @type {HTMLElement} */ (this._root);
    const inputs = /** @type {HTMLInputElement[]} */ (this._inputs);
    const clearable = !!(p.allowClear && (value || this._texts[0] || this._texts[1]) && !disabled);

    this.applyPart(root, part('root', pickerRoot({ size, status: p.status, disabled, variant: p.variant, active: this._open })));
    inputs.forEach((input, which) => {
      const placeholder = Array.isArray(p.placeholder) ? p.placeholder[which] : undefined;
      setAttrs(input, {
        placeholder: placeholder ?? (which === 0 ? texts.startPlaceholder : texts.endPlaceholder),
        disabled,
        'aria-expanded': this._open ? 'true' : 'false',
        'aria-invalid': p.status === 'error' ? 'true' : null,
        'aria-label': which === 0 ? (p.label ?? null) : null,
      });
      if (input.value !== this._texts[which]) input.value = this._texts[which];
      this.applyPart(input, part('input', RANGE_PICKER_PARTS.input));
      const box = /** @type {HTMLElement[]} */ (this._boxes)[which];
      const bar = /** @type {HTMLElement[]} */ (this._bars)[which];
      if (this._open && this._active === which) {
        if (bar.parentNode !== box) box.append(bar);
      } else bar.remove();
    });
    this.applyPart(/** @type {HTMLElement} */ (this._separator), part('separator', RANGE_PICKER_PARTS.separator));
    this.applyPart(/** @type {any} */ (this._suffix), part('suffix', pickerSuffix(clearable)));
    const clear = /** @type {HTMLElement} */ (this._clear);
    if (clearable) {
      if (clear.parentNode !== root) root.insertBefore(clear, /** @type {HTMLInputElement[]} */ (this._proxies)[0]);
      setAttrs(clear, { 'aria-label': texts.clear });
      this.applyPart(clear, part('clear', RANGE_PICKER_PARTS.clear));
    } else clear.remove();
    /** @type {HTMLInputElement[]} */ (this._proxies).forEach((proxy, i) => syncProxy(proxy, { name: p.name, value: value?.[i] ?? '', required: p.required, disabled, form: p.form }));

    if (this._open) this._renderPopup(p, part, texts, value);
  }

  /**
   * @param {boolean} second
   * @returns {MonthBox}
   */
  _makeMonth(second) {
    /** @param {number} delta */
    const nav = (delta) => () => {
      this._view = addMonths(this._view, delta);
      this.requestUpdate();
    };
    const title = h('span', { className: RANGE_PICKER_PARTS.title, attrs: { 'aria-live': 'polite' } });
    const navs = second
      ? [headerButton(ChevronRight, nav(1)), headerButton(ChevronsRight, nav(12))]
      : [headerButton(ChevronsLeft, nav(-12)), headerButton(ChevronLeft, nav(-1)), headerButton(ChevronRight, nav(1)), headerButton(ChevronsRight, nav(12))];
    const header = h('div', {}, second ? [title, ...navs] : [navs[0], navs[1], title, navs[2], navs[3]]);
    const body = h('div', { attrs: { role: 'grid' } });
    const weekdays = Array.from({ length: 7 }, () => h('span', { attrs: { role: 'columnheader' } }));
    /** @type {MonthBox} */
    const box = { panel: h('div', {}, [header, body]), header, title, navs, body, weekdays, slots: [], days: [] };
    box.slots = Array.from({ length: 42 }, (_, i) => {
      const band = h('span', { attrs: { 'aria-hidden': 'true' } });
      const btn = h('button', {
        attrs: { type: 'button', tabindex: '-1', role: 'gridcell' },
        on: {
          click: () => this._pick(box.days[i]),
          mouseenter: () => {
            const iso = toISO(box.days[i]);
            if (this._allowed(iso) && (this._draft || !Array.isArray(this._hover)) && this._hover !== iso) {
              this._hover = iso;
              this.requestUpdate();
            }
          },
        },
      });
      return { out: h('span', { attrs: { 'aria-hidden': 'true' } }), day: h('div', { className: RANGE_PICKER_PARTS.day }, [btn]), band, btn, nodes: [] };
    });
    body.append(...weekdays);
    return box;
  }

  _makePopup() {
    const pop = h('div', { attrs: { 'data-popup': '', role: 'dialog' }, on: { mousedown: (e) => e.preventDefault() } });
    const presets = h('ul');
    const months = [this._makeMonth(false), this._makeMonth(true)];
    const monthRow = h('div', {
      className: RANGE_PICKER_PARTS.months,
      on: {
        mouseleave: () => {
          if (!Array.isArray(this._hover) && this._hover !== null) {
            this._hover = null;
            this.requestUpdate();
          }
        },
      },
    }, [months[0].panel, months[1].panel]);
    const extra = h('div');
    const footer = h('div', { attrs: { 'aria-live': 'polite' } });
    const main = h('div', { className: RANGE_PICKER_PARTS.main }, [monthRow, footer]);
    pop.append(main);
    document.body.append(pop);
    this._popup = pop;
    this._pp = { presets, main, months, extra, footer };
    this.slotTarget('footer', extra);
  }

  /**
   * @param {Record<string, any>} p
   * @param {(name: string, base?: string, style?: Record<string, any>) => any} part
   * @param {Record<string, any>} texts
   * @param {[string, string] | null} value
   */
  _renderPopup(p, part, texts, value) {
    if (!this._popup) this._makePopup();
    const pop = /** @type {HTMLElement} */ (this._popup);
    const x = /** @type {NonNullable<typeof this._pp>} */ (this._pp);

    // quick ranges
    const presets = p.presets === undefined && this.getAttribute('presets') === '' ? true : p.presets;
    const list = presets === true ? DEFAULT_PRESETS : Array.isArray(presets) ? presets : [];
    this._presetList = list;
    /** @param {any} item */
    const label = (item) => (typeof item === 'string' ? (texts.presets?.[item] ?? item) : item?.label);
    if (list.length) {
      if (x.presets.parentNode !== pop) pop.insertBefore(x.presets, x.main);
      this.applyPart(x.presets, part('presets', RANGE_PICKER_PARTS.presets));
      if (this._presetButtons.length !== list.length) {
        this._presetButtons = list.map((_, i) =>
          h('button', {
            attrs: { type: 'button' },
            on: {
              mouseenter: () => {
                const range = presetRange(this._presetList[i]);
                if (!this._draft && range) {
                  this._hover = range;
                  this.requestUpdate();
                }
              },
              mouseleave: () => {
                if (!this._draft) {
                  this._hover = null;
                  this.requestUpdate();
                }
              },
              click: () => {
                const range = presetRange(this._presetList[i]);
                if (range) this._commit(range);
              },
            },
          })
        );
        x.presets.replaceChildren(...this._presetButtons.map((b) => h('li', {}, [b])));
      }
      list.forEach((item, i) => {
        const btn = /** @type {HTMLButtonElement} */ (this._presetButtons[i]);
        const range = presetRange(item);
        btn.textContent = label(item) ?? '';
        btn.disabled = !range || !this._allowed(range[0]) || !this._allowed(range[1]);
        this.applyPart(btn, part('preset', rangePreset(isPreset(value, item))));
      });
    } else x.presets.remove();

    // months
    const hover = this._hover;
    const preview = Array.isArray(hover) ? hover : this._draft ? orderRange(this._draft, hover ?? this._draft) : value;
    const todayISO = toISO(startOfToday());
    const cursorISO = toISO(this._cursor);
    x.months.forEach((m, mi) => {
      const second = mi === 1;
      const first = addMonths(this._view, mi);
      const title = `${texts.months[first.getMonth()]} ${first.getFullYear()}`;
      this.applyPart(m.panel, part('panel', rangePanel(second)));
      this.applyPart(m.header, part('header', RANGE_PICKER_PARTS.header));
      m.title.textContent = title;
      const labels = second ? [texts.nextMonth, texts.nextYear] : [texts.prevYear, texts.prevMonth, texts.nextMonth, texts.nextYear];
      m.navs.forEach((b, i) => {
        setAttrs(b, { 'aria-label': labels[i] });
        // on a narrow screen only one month shows, so it carries the forward buttons too
        b.className = pickerNav(!second && i >= 2 && 'sm:hidden');
      });
      setAttrs(m.body, { 'aria-label': title });
      this.applyPart(m.body, part('body', RANGE_PICKER_PARTS.body));
      m.weekdays.forEach((w, i) => {
        w.textContent = texts.weekdays[i] ?? '';
        this.applyPart(w, part('weekday', RANGE_PICKER_PARTS.weekday));
      });
      m.days = monthGrid(first);
      const [a, b] = preview ?? [];
      m.days.forEach((d, i) => {
        const s = m.slots[i];
        const iso = toISO(d);
        const at = m.body.childNodes[7 + i] ?? null;
        if (d.getMonth() !== first.getMonth()) {
          if (at !== s.out) m.body.insertBefore(s.out, at);
          s.day.remove();
          return;
        }
        if (at !== s.day) m.body.insertBefore(s.day, at);
        s.out.remove();
        const ok = this._allowed(iso);
        const isStart = iso === a;
        const isEnd = iso === b;
        const within = !!(a && b && iso > a && iso < b);
        if (a && b && a !== b && (within || isStart || isEnd)) {
          s.band.className = rangeBand(isStart, isEnd);
          if (s.band.parentNode !== s.day) s.day.insertBefore(s.band, s.btn);
        } else s.band.remove();
        setAttrs(s.btn, { 'aria-selected': isStart || isEnd || within ? 'true' : null, 'aria-disabled': ok ? null : 'true', 'aria-current': iso === todayISO ? 'date' : null });
        this.applyPart(s.btn, part('cell', rangeCell({ allowed: ok, end: isStart || isEnd, today: iso === todayISO, cursor: iso === cursorISO })));
        if (p.cellRender) {
          if (!s.nodes.length) s.btn.textContent = '';
          s.nodes = putContent(s.btn, s.nodes, p.cellRender(iso, { date: d, type: 'date', today: iso === todayISO, selected: isStart || isEnd, disabled: !ok, inRange: within, start: isStart, end: isEnd }));
        } else {
          s.nodes = [];
          const text = String(d.getDate());
          if (s.btn.textContent !== text || s.btn.childNodes.length !== 1) s.btn.textContent = text;
        }
      });
      // drop what is left over from the previous month
      while (m.body.childNodes.length > 49) m.body.lastChild?.remove();
    });

    // extra: slot="footer" content and / or renderExtraFooter()
    this._extraNodes = putContent(x.extra, this._extraNodes, p.renderExtraFooter ? p.renderExtraFooter() : null, (n) => this.mark(n));
    if (this._extraNodes.length || this.hasSlotted('footer')) {
      if (x.extra.parentNode !== x.main) x.main.insertBefore(x.extra, x.footer);
      this.applyPart(x.extra, part('extra', RANGE_PICKER_PARTS.extra));
    } else x.extra.remove();

    this.applyPart(x.footer, part('footer', RANGE_PICKER_PARTS.footer));
    if (this._draft) x.footer.replaceChildren(h('span', { text: texts.pickEnd }));
    else if (preview) {
      x.footer.replaceChildren(
        h('span', { className: RANGE_PICKER_PARTS.footerRange, text: `${preview[0]} → ${preview[1]}` }),
        h('span', { className: RANGE_PICKER_PARTS.footerDays, text: texts.days(daysBetween(preview[0], preview[1])) })
      );
    } else x.footer.replaceChildren(h('span', { text: ' ' }));

    const theme = themeVars(this.config.theme);
    this.applyPart(pop, part('popup', RANGE_PICKER_PARTS.popup, { ...theme, ...popupPlacement(this._pos) }));
    if (this._root) this._pos = placeUnder(this._root, pop);
    this.applyPart(pop, part('popup', RANGE_PICKER_PARTS.popup, { ...theme, ...popupPlacement(this._pos) }));
  }

  /**
   * Moves focus to the start input.
   * @param {FocusOptions} [options]
   */
  focus(options) {
    this._inputs?.[0].focus(options);
  }

  blur() {
    for (const input of this._inputs ?? []) input.blur();
  }
}

EuiRangePicker.define('eui-range-picker');
