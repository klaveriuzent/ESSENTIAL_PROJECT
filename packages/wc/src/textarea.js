/*
 * <eui-textarea>: Input.TextArea as a custom element.
 *   <eui-textarea name="note" rows="3" show-count maxlength="200"></eui-textarea>
 *   <eui-textarea auto-size='{"minRows":2,"maxRows":6}'></eui-textarea>
 *
 * Form: the native <textarea> inside carries name / value / required / disabled / readonly /
 * placeholder / maxlength / form, so a plain form post sends the text and native validation works.
 * `id` moves to the inner textarea, so <label for="..."> points at it.
 *
 * auto-size: presence (or true) grows with the content; { minRows, maxRows } limits it.
 *
 * Events (CustomEvent, bubbling):
 *   input   on every keystroke: detail { value }  (React's onChange)
 *   change  when the text is committed (blur after editing): detail { value }; the native input /
 *           change events of the inner textarea do not leave the element
 *
 * The `value` property reads the current text; setting it (or the attribute) replaces the text.
 * Methods: focus(), blur(), select().
 * Parts: root, textarea, count (data-slot="textarea", "textarea-textarea", "textarea-count").
 * Preset: configure({ components: { 'Input.TextArea': { ... } } }).
 */
import { INPUT_PARTS, autoSizeHeight, textareaLook } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { EuiElement } from './base.js';
import { h, setAttrs } from './dom.js';
import { FIELD_PROPS, syncValue, textValueAccessor, wireField } from './input.js';
import { place } from './portal.js';

export class EuiTextarea extends EuiElement {
  static part = 'textarea';
  static preset = 'Input.TextArea';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    ...FIELD_PROPS,
    rows: { type: 'number', default: 4 },
    autoSize: { type: 'json', attribute: 'auto-size', tsType: 'boolean | { minRows?: number; maxRows?: number }' },
  };

  constructor() {
    super();
    /** @type {string | undefined} */
    this._value = undefined;
    /** @type {any} */
    this._seen = undefined;
  }

  connected() {
    if (this._onReset) document.addEventListener('reset', this._onReset, true);
  }

  disconnected() {
    if (this._onReset) document.removeEventListener('reset', this._onReset, true);
    this._ro?.disconnect();
    this._ro = undefined;
  }

  /** auto-size from the prop, or true for the bare attribute */
  _autoSize() {
    const v = this.prop('autoSize');
    if (v !== undefined) return v;
    return this.getAttribute('auto-size') === '' ? true : undefined;
  }

  _resize() {
    const el = this._field;
    const auto = this._autoSize();
    if (!auto || !el) return;
    el.style.height = 'auto';
    const { height, overflowY } = autoSizeHeight(el, auto?.maxRows);
    el.style.height = `${height}px`;
    el.style.overflowY = overflowY;
  }

  /** @param {Record<string, any>} p */
  render(p) {
    if (!this._field) {
      this._field = /** @type {HTMLTextAreaElement} */ (h('textarea'));
      wireField(this, this._field);
      document.addEventListener('reset', /** @type {any} */ (this)._onReset, true);
      this._root = h('div');
      this._count = h('div');
    }
    syncValue(this, p);
    const field = this._field;
    const root = /** @type {HTMLElement} */ (this._root);
    const text = this._value ?? '';
    const part = this.parts(p);
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const disabled = !!p.disabled;
    const auto = this._autoSize();

    this.own(root);
    place(root, [field, p.showCount && this._count], [field, this._count]);
    this.applyPart(root, part('root', INPUT_PARTS.textareaRoot));
    // a height the user dragged to (resize handle) survives the re-render on each keystroke
    const dragged = field.style.height;
    this.applyPart(field, part('textarea', textareaLook({ size, status: p.status, disabled, variant: p.variant ?? 'outlined', autoSize: !!auto })));
    if (!auto && dragged && !field.style.height) field.style.height = dragged;
    if (p.showCount) {
      this.applyPart(/** @type {HTMLElement} */ (this._count), part('count', INPUT_PARTS.textareaCount));
      /** @type {HTMLElement} */ (this._count).textContent = `${text.length}${p.maxLength ? ` / ${p.maxLength}` : ''}`;
    }
    setAttrs(field, {
      id: p.id ?? null,
      rows: auto?.minRows ?? p.rows,
      name: p.name ?? null,
      placeholder: p.placeholder ?? null,
      required: !!p.required,
      disabled,
      readonly: !!p.readOnly,
      maxlength: p.maxLength ?? null,
      autocomplete: p.autoComplete ?? null,
      form: p.form ?? null,
      'aria-invalid': p.status === 'error' ? 'true' : null,
      'aria-label': p.label ?? null,
      'aria-labelledby': p.labelledby ?? null,
      'aria-describedby': p.describedby ?? null,
    });
    const initial = String(p.defaultValue ?? p.value ?? '');
    if (field.defaultValue !== initial) field.defaultValue = initial;
    if (field.value !== text) field.value = text;

    this._resize();
    // lines re-wrap when the width changes, and a textarea shown later (closed tab) measured 0
    if (auto && !this._ro && typeof ResizeObserver !== 'undefined') {
      let width = field.offsetWidth;
      this._ro = new ResizeObserver(() => {
        if (field.offsetWidth === width) return;
        width = field.offsetWidth;
        this._resize();
      });
      this._ro.observe(field);
    } else if (!auto && this._ro) {
      this._ro.disconnect();
      this._ro = undefined;
    }
  }

  /**
   * Moves focus to the inner textarea.
   * @param {FocusOptions} [options]
   */
  focus(options) {
    this._field?.focus(options);
  }

  blur() {
    this._field?.blur();
  }

  /** Selects the text. */
  select() {
    this._field?.select();
  }
}

EuiTextarea.define('eui-textarea');
textValueAccessor(EuiTextarea);
