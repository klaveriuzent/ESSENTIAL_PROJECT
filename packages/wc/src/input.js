/*
 * <eui-input>, <eui-input-password>, <eui-input-search>: the Input component and its Password and
 * Search members as custom elements.
 *   <eui-input name="vendor" placeholder="Vendor name" allow-clear show-count maxlength="40"></eui-input>
 *   <eui-input addon-before="https://" addon-after=".co.id" name="site"></eui-input>
 *   <eui-input-password name="password" required></eui-input-password>
 *   <eui-input-search enter-button="Search" placeholder="Order number"></eui-input-search>
 *
 * Form: the native <input> inside carries name / value / required / disabled / readonly /
 * placeholder / maxlength / autocomplete / type / form / inputmode / pattern, so a plain form post
 * (Razor, Laravel, ...) sends the value and native validation works. `id` moves to the inner input,
 * so <label for="..."> points at it.
 *
 * Content: prefix, suffix, addon-before and addon-after are text attributes or slotted elements
 * (slot="prefix", slot="suffix", slot="addon-before", slot="addon-after"); slotted content wins.
 * The prefix property is `prefixText` (Element already has a read-only `prefix`); the attribute
 * stays prefix="...".
 *
 * Events (CustomEvent, bubbling):
 *   input        on every keystroke and on clear: detail { value }  (React's onChange)
 *   change       when the value is committed (blur after editing, or clear): detail { value }; the
 *                native input / change events of the inner input do not leave the element
 *   press-enter  Enter in the input: detail { value }
 *   search       (<eui-input-search>) Enter or the search button: detail { value }
 *
 * The `value` property reads the current text; setting it (or the attribute) replaces the text.
 * default-value is the starting text when there is no value. Methods: focus(), blur(), select().
 *
 * Parts (data-slot="input-<part>"): root, box, input, prefix, suffix, clear, count, addon-before,
 * addon-after; Password adds toggle, Search adds search. Without addons the box is the root itself.
 * Presets: configure({ components: { Input, 'Input.Password', 'Input.Search' } }); the member's
 * preset sits on top of the Input preset.
 */
import { INPUT_PARTS, inputAddon, inputBox, inputGroup, searchButton } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { innerInput } from '@klaveriuzent/essential-ui-core/recipes/field.js';
import { CircleX, Eye, EyeOff, Loader2, Search } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.js';
import { h, setAttrs, svgIcon } from './dom.js';
import { place } from './portal.js';

/**
 * @typedef {{ value: string }} InputValueDetail  detail of the input / change / press-enter / search events
 */

const SIZE = "'large' | 'middle' | 'small'";
const VARIANT = "'outlined' | 'filled' | 'borderless' | 'underlined'";
const STATUS = "'error' | 'warning' | ''";

/** Props shared by the text fields (Input and its members, TextArea). */
export const FIELD_PROPS = /** @type {Record<string, import('./base.js').PropDef>} */ ({
  value: { type: 'string' },
  defaultValue: { type: 'string', attribute: 'default-value' },
  name: { type: 'string' },
  placeholder: { type: 'string' },
  required: { type: 'boolean' },
  disabled: { type: 'boolean' },
  readOnly: { type: 'boolean', attribute: 'readonly' },
  maxLength: { type: 'number', attribute: 'maxlength' },
  autoComplete: { type: 'string', attribute: 'autocomplete' },
  form: { type: 'string' },
  size: { type: 'string', tsType: SIZE },
  variant: { type: 'string', tsType: VARIANT },
  status: { type: 'string', tsType: STATUS },
  showCount: { type: 'boolean', attribute: 'show-count' },
  id: { type: 'string', consume: true },
  label: { type: 'string', attribute: 'aria-label' },
  labelledby: { type: 'string', attribute: 'aria-labelledby' },
  describedby: { type: 'string', attribute: 'aria-describedby' },
  locale: { type: 'json', tsType: 'Record<string, string>' },
});

/**
 * Value handling shared by the text fields: the text lives in the element (and the native field);
 * a new `value` prop (attribute or property) replaces it.
 * @param {any} el
 * @param {Record<string, any>} p
 */
export function syncValue(el, p) {
  if (el._value === undefined) {
    el._value = String(p.value ?? p.defaultValue ?? '');
    el._seen = p.value;
  } else if (p.value !== el._seen) {
    el._value = p.value == null ? '' : String(p.value);
    el._seen = p.value;
  }
}

/**
 * Wires a native <input> / <textarea> to the element's input / change events and form reset.
 * @param {any} el
 * @param {HTMLInputElement | HTMLTextAreaElement} field
 */
export function wireField(el, field) {
  field.addEventListener('input', (e) => {
    e.stopPropagation();
    el._value = field.value;
    el.requestUpdate();
    el.emit('input', { value: field.value });
  });
  field.addEventListener('change', (e) => {
    e.stopPropagation();
    el.emit('change', { value: field.value });
  });
  // a form reset puts the native field back to its default; follow it
  el._onReset = (/** @type {Event} */ e) => {
    if (!field.form || e.target !== field.form) return;
    setTimeout(() => {
      el._value = field.value;
      el.requestUpdate();
    }, 0);
  };
}

/**
 * Installs the `value` accessor of a text field: it reads the current text, and setting it replaces
 * the text. Installed at runtime (after define), so the declarations keep `value` a plain typed prop
 * that subclasses share.
 * @param {any} Class
 */
export function textValueAccessor(Class) {
  Object.defineProperty(Class.prototype, 'value', {
    configurable: true,
    get() {
      return this._value ?? this.prop('value') ?? this.prop('defaultValue') ?? '';
    },
    set(v) {
      this._own.value = v;
      this._value = v == null ? '' : String(v);
      this._seen = v;
      const field = this._input ?? this._field;
      if (field) field.value = this._value;
      this.requestUpdate();
    },
  });
}

export class EuiInput extends EuiElement {
  static part = 'input';
  static preset = 'Input';
  /** 'input' | 'password' | 'search' */
  static kind = 'input';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    ...FIELD_PROPS,
    type: { type: 'string', default: 'text' },
    inputMode: { type: 'string', attribute: 'inputmode', consume: true },
    pattern: { type: 'string' },
    prefixText: { type: 'string', attribute: 'prefix' },
    suffix: { type: 'string' },
    addonBefore: { type: 'string', attribute: 'addon-before' },
    addonAfter: { type: 'string', attribute: 'addon-after' },
    allowClear: { type: 'boolean', attribute: 'allow-clear' },
  };

  constructor() {
    super();
    /** @type {string | undefined} */
    this._value = undefined;
    /** @type {any} */
    this._seen = undefined;
    /** text nodes standing in for empty slots */
    this._texts = /** @type {Record<string, Text>} */ ({});
    this._visible = false;
  }


  connected() {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  disconnected() {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
  }

  _build() {
    const kind = /** @type {typeof EuiInput} */ (this.constructor).kind;
    this._input = /** @type {HTMLInputElement} */ (h('input'));
    wireField(this, this._input);
    document.addEventListener('reset', /** @type {any} */ (this)._onReset, true);
    this._input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      this.emit('press-enter', { value: this.value });
      if (kind === 'search') this._search();
    });
    this._box = h('span');
    this._group = h('div');
    this._prefix = h('span');
    this._suffix = h('span');
    this._before = h('span');
    this._after = h('span');
    this._count = h('span');
    this._clear = h('button', { attrs: { type: 'button' }, on: { click: () => this._clearValue() } }, [svgIcon(CircleX)]);
    this.slotTarget('prefix', this._prefix);
    this.slotTarget('addon-before', this._before);
    if (kind === 'password') {
      // the toggle comes after the app's own suffix instead of replacing it
      this._suffixApp = h('span', { className: 'contents' });
      this._toggle = h('button', { attrs: { type: 'button' }, on: { click: () => this._flip() } });
      this._toggleGroup = h('span', { className: INPUT_PARTS.toggleGroup }, [this._suffixApp, this._toggle]);
      this._suffix.append(this._toggleGroup);
      this.slotTarget('suffix', this._suffixApp);
    } else if (kind === 'input') {
      this.slotTarget('suffix', this._suffix);
    }
    if (kind === 'search') {
      this._searchBtn = h('button', { attrs: { type: 'button' }, on: { click: () => this._search() } });
      this.slotTarget('enter-button', this._searchBtn);
    } else {
      this.slotTarget('addon-after', this._after);
    }
  }

  /**
   * Shows `text` in `target` while slot `name` is empty.
   * @param {string} name
   * @param {Element} target
   * @param {unknown} text
   */
  _fill(name, target, text) {
    let node = this._texts[name];
    if (this.hasSlotted(name) || text === undefined || text === null || text === '') {
      node?.remove();
      return;
    }
    if (!node) node = this._texts[name] = this.mark(document.createTextNode(''));
    node.data = String(text);
    if (node.parentNode !== target) target.append(node);
  }

  /**
   * @param {string} name
   * @param {unknown} text
   */
  _has(name, text) {
    return this.hasSlotted(name) || (text !== undefined && text !== null && text !== '');
  }

  _clearValue() {
    if (!this._input) return;
    this._value = '';
    this._input.value = '';
    this.requestUpdate();
    this.emit('input', { value: '' });
    this.emit('change', { value: '' });
    this._input.focus();
  }

  _flip() {
    this._visible = !this._visible;
    this.requestUpdate();
  }

  _search() {
    this.emit('search', { value: this.value });
  }

  /** @param {Record<string, any>} p */
  render(p) {
    const kind = /** @type {typeof EuiInput} */ (this.constructor).kind;
    if (!this._input) this._build();
    syncValue(this, p);
    const input = /** @type {HTMLInputElement} */ (this._input);
    const text = this._value ?? '';
    const part = this.parts(p);
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const variant = p.variant ?? 'outlined';
    const status = p.status;
    const t = this.texts('Input', p.locale);

    // search: enter-button is true (presence), false, or the button's text
    const eb = p.enterButton;
    const enterText = typeof eb === 'string' && eb !== '' && eb !== 'true' && eb !== 'false' ? eb : undefined;
    const enter = kind === 'search' && (this.hasSlotted('enter-button') || !!enterText || eb === true || eb === '' || eb === 'true');

    this._fill('prefix', this._prefix, p.prefixText);
    this._fill('addon-before', this._before, p.addonBefore);
    const hasPrefix = this._has('prefix', p.prefixText);
    const hasBefore = this._has('addon-before', p.addonBefore);
    let hasSuffix;
    let hasAfter;
    if (kind === 'search') {
      // like the React Search: the search button takes the suffix (or, with enter-button, the addon after)
      hasSuffix = !enter;
      hasAfter = enter;
    } else {
      this._fill('addon-after', this._after, p.addonAfter);
      hasAfter = this._has('addon-after', p.addonAfter);
      if (kind === 'password') {
        this._fill('suffix', this._suffixApp, p.suffix);
        hasSuffix = p.visibilityToggle !== false || this._has('suffix', p.suffix);
      } else {
        this._fill('suffix', this._suffix, p.suffix);
        hasSuffix = this._has('suffix', p.suffix);
      }
    }
    const hasAddon = hasBefore || hasAfter;

    // structure: the box alone, or the group with addons around the box
    const box = this._box;
    const group = this._group;
    if (hasAddon) {
      this.own(group);
      place(group, [hasBefore && this._before, box, hasAfter && this._after], [this._before, box, this._after]);
    } else {
      this.own(box);
      this.drop(group);
    }
    const showClear = !!p.allowClear && text !== '' && !disabled;
    place(box, [hasPrefix && this._prefix, input, showClear && this._clear, p.showCount && this._count, hasSuffix && this._suffix], [this._prefix, input, this._clear, this._count, this._suffix]);

    // parts
    const boxClass = inputBox({ size, status, disabled, variant, addonBefore: hasBefore, addonAfter: hasAfter });
    if (hasAddon) {
      this.applyPart(group, part('root', inputGroup(size)));
      this.applyPart(box, part('box', boxClass));
    } else this.applyPart(box, part('root', part.cls('box', boxClass), part.sty('box')));
    if (hasPrefix) this.applyPart(this._prefix, part('prefix', INPUT_PARTS.icon));
    if (hasSuffix) this.applyPart(this._suffix, part('suffix', INPUT_PARTS.icon));
    if (hasBefore) this.applyPart(this._before, part('addon-before', inputAddon('before', size)));
    if (hasAfter) this.applyPart(this._after, part('addon-after', inputAddon('after', size)));
    if (showClear) {
      this.applyPart(this._clear, part('clear', INPUT_PARTS.clear));
      setAttrs(this._clear, { 'aria-label': t.clear });
    }
    if (p.showCount) {
      this.applyPart(this._count, part('count', INPUT_PARTS.count));
      this._count.textContent = `${text.length}${p.maxLength ? ` / ${p.maxLength}` : ''}`;
    }

    if (kind === 'password') this._renderToggle(p, part, t);
    if (kind === 'search') this._renderSearch(p, part, t, { enter, enterText, size, disabled });

    // the native input
    this.applyPart(input, part('input', innerInput));
    setAttrs(input, {
      id: p.id ?? null,
      type: kind === 'password' ? (this._visible ? 'text' : 'password') : p.type,
      name: p.name ?? null,
      placeholder: p.placeholder ?? null,
      required: !!p.required,
      disabled,
      readonly: !!p.readOnly,
      maxlength: p.maxLength ?? null,
      autocomplete: p.autoComplete ?? null,
      form: p.form ?? null,
      inputmode: p.inputMode ?? null,
      pattern: p.pattern ?? null,
      'aria-invalid': status === 'error' ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': p.describedby ?? null,
    });
    // the starting text is the native default, so a form reset goes back to it
    const initial = String(p.defaultValue ?? p.value ?? '');
    if (input.defaultValue !== initial) input.defaultValue = initial;
    if (input.value !== text) input.value = text;
  }

  /**
   * @param {Record<string, any>} p
   * @param {any} part
   * @param {Record<string, any>} t
   */
  _renderToggle(p, part, t) {
    const toggle = /** @type {HTMLElement} */ (this._toggle);
    const on = p.visibilityToggle !== false;
    place(/** @type {HTMLElement} */ (this._toggleGroup), [this._suffixApp, on && toggle], [this._suffixApp, toggle]);
    if (!on) return;
    this.applyPart(toggle, part('toggle', INPUT_PARTS.toggle));
    setAttrs(toggle, { 'aria-label': this._visible ? t.hidePassword : t.showPassword });
    const custom = typeof p.iconRender === 'function' ? p.iconRender(this._visible) : null;
    const key = custom ? null : this._visible ? 'off' : 'on';
    if (custom || this._iconKey !== key) {
      toggle.replaceChildren(custom ?? svgIcon(this._visible ? EyeOff : Eye));
      this._iconKey = key;
    }
  }

  /**
   * @param {Record<string, any>} p
   * @param {any} part
   * @param {Record<string, any>} t
   * @param {{ enter: boolean, enterText: string | undefined, size: string, disabled: boolean }} o
   */
  _renderSearch(p, part, t, { enter, enterText, size, disabled }) {
    const btn = /** @type {HTMLElement} */ (this._searchBtn);
    const iconKey = p.loading ? 'loading' : 'search';
    if (this._searchIconKey !== iconKey) {
      this._searchIcon = this.mark(svgIcon(p.loading ? Loader2 : Search, { className: p.loading ? INPUT_PARTS.spinner : undefined }));
      this._searchIconKey = iconKey;
    }
    const icon = /** @type {Element} */ (this._searchIcon);
    const parent = enter ? /** @type {HTMLElement} */ (this._after) : /** @type {HTMLElement} */ (this._suffix);
    place(parent, [btn], [btn]);
    // a new icon replaces the old one; slotted enter-button content (always in the button) stays
    for (const n of [...btn.childNodes]) if (n !== icon && n.nodeType === 1 && this._managed.has(n)) n.remove();
    const custom = enter && (this.hasSlotted('enter-button') || !!enterText);
    this._fill('enter-button', btn, enter ? enterText : undefined);
    // the icon alone, or the spinner before the button's own text while loading
    if (!custom || p.loading) {
      if (btn.firstChild !== icon) btn.insertBefore(icon, btn.firstChild);
    } else icon.remove();
    this.applyPart(btn, enter ? part('search', searchButton({ disabled, size: /** @type {any} */ (size) })) : part('search', INPUT_PARTS.searchIcon));
    // React gives the icon-only button a name; the enter button is named by its text
    setAttrs(btn, { disabled, 'aria-label': enter ? null : t.search });
  }

  /**
   * Moves focus to the inner input.
   * @param {FocusOptions} [options]
   */
  focus(options) {
    this._input?.focus(options);
  }

  blur() {
    this._input?.blur();
  }

  /** Selects the text. */
  select() {
    this._input?.select();
  }
}

export class EuiInputPassword extends EuiInput {
  static preset = 'Input.Password';
  static basePresets = ['Input'];
  static kind = 'password';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    ...EuiInput.props,
    visibilityToggle: { type: 'boolean', attribute: 'visibility-toggle', default: true },
    iconRender: { type: 'json', attribute: false, tsType: '(visible: boolean) => Node' },
  };
}

export class EuiInputSearch extends EuiInput {
  static preset = 'Input.Search';
  static basePresets = ['Input'];
  static kind = 'search';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    ...EuiInput.props,
    enterButton: { type: 'string', attribute: 'enter-button', tsType: 'boolean | string' },
    loading: { type: 'boolean', default: false },
  };
}

EuiInput.define('eui-input');
EuiInputPassword.define('eui-input-password');
EuiInputSearch.define('eui-input-search');
for (const C of [EuiInput, EuiInputPassword, EuiInputSearch]) textValueAccessor(C);
