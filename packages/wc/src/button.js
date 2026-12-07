/*
 * <eui-button>: the Button component as a custom element.
 *   <eui-button type="primary" icon="plus">New request</eui-button>
 *   <eui-button html-type="submit" loading>Save</eui-button>
 *   <eui-button href="/orders" target="_blank">Orders</eui-button>
 * The root part is a native <button> (or <a> with href), so keyboard use, focus, form submit and
 * screen readers work as usual. An icon is a built-in name (icon="plus") or any element with
 * slot="icon". Parts: root, icon, label, spinner (data-slot="button", "button-icon", ...).
 */
import { BUTTON_PARTS, buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { Loader2 } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.js';
import { h, setAttrs, svgIcon } from './dom.js';
import { icon as builtInIcon } from './icons.js';

export class EuiButton extends EuiElement {
  static part = 'button';
  static preset = 'Button';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    type: { type: 'string', default: 'default', tsType: "'primary' | 'default' | 'dashed' | 'text' | 'link'" },
    danger: { type: 'boolean', default: false },
    variant: { type: 'string', tsType: "'solid' | 'outlined' | 'dashed' | 'filled' | 'text' | 'link'" },
    color: { type: 'string' },
    size: { type: 'string', tsType: "'large' | 'middle' | 'small'" },
    icon: { type: 'string' },
    shape: { type: 'string', default: 'default', tsType: "'default' | 'circle' | 'round'" },
    loading: { type: 'boolean', default: false },
    disabled: { type: 'boolean', default: false },
    block: { type: 'boolean', default: false },
    htmlType: { type: 'string', attribute: 'html-type', default: 'button', tsType: "'button' | 'submit' | 'reset'" },
    href: { type: 'string' },
    target: { type: 'string' },
    rel: { type: 'string' },
    name: { type: 'string' },
    value: { type: 'string' },
    label: { type: 'string', attribute: 'aria-label' },
    title: { type: 'string', consume: true },
  };

  connected() {
    // While loading, a click does nothing: it stops here, before the inner button and the app's
    // listeners, and a submit button does not submit its form.
    if (!this._guard) {
      this._guard = (e) => {
        if (this.prop('loading') && e.target !== this) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      this.addEventListener('click', this._guard, true);
    }
  }

  /** @param {Record<string, any>} p */
  render(p) {
    const tag = p.href ? 'a' : 'button';
    if (!this._el || this._el.localName !== tag) {
      const old = this._el;
      this._el = h(tag);
      this._label = this._label ?? h('span');
      this._iconBox = this._iconBox ?? h('span');
      this._spinner = this._spinner ?? h('span', {}, [svgIcon(Loader2)]);
      this.own(this._el, old ?? null);
      this.drop(old);
      this.slotTarget('default', this._label);
      this.slotTarget('icon', this._iconBox);
    }
    const el = this._el;
    const part = this.parts(p);

    // icon: a built-in name, or slotted content
    if (this._iconName !== p.icon) {
      this._builtIn?.remove();
      this._builtIn = p.icon ? builtInIcon(p.icon) : null;
      if (this._builtIn) this._iconBox.prepend(this.mark(this._builtIn));
      this._iconName = p.icon;
    }
    const hasIcon = !!this._builtIn || this.hasSlotted('icon');
    const hasLabel = this.hasSlotted('default');
    const iconOnly = (hasIcon || p.loading) && !hasLabel;
    const size = p.size ?? this.config.componentSize ?? 'middle';
    const look = buttonLook({ type: p.type, danger: p.danger, variant: p.variant, color: p.color, size, shape: p.shape, iconOnly, block: p.block, loading: p.loading });
    this.applyPart(el, part('root', look.className, look.style));

    // children in order: spinner or icon, then the label
    const kids = [p.loading ? this._spinner : hasIcon ? this._iconBox : null, hasLabel ? this._label : null].filter(Boolean);
    for (const k of [this._spinner, this._iconBox, this._label]) if (!kids.includes(k) && k.parentNode === el) el.removeChild(k);
    kids.forEach((k, i) => {
      if (el.childNodes[i] !== k) el.insertBefore(k, el.childNodes[i] ?? null);
    });
    if (p.loading) this.applyPart(this._spinner, part('spinner', BUTTON_PARTS.spinner));
    if (hasIcon) this.applyPart(this._iconBox, part('icon', BUTTON_PARTS.icon));
    if (hasLabel) this.applyPart(this._label, part('label', BUTTON_PARTS.label));

    const common = {
      'aria-busy': p.loading ? 'true' : null,
      'aria-label': p.label ?? null,
      title: p.title ?? null,
    };
    if (tag === 'a') {
      // a new tab gets no handle back to this page (rel noopener noreferrer), unless the app sets its own rel
      setAttrs(el, { ...common, href: p.disabled ? null : p.href, target: p.target ?? null, rel: p.rel ?? (p.target === '_blank' ? 'noopener noreferrer' : null), 'aria-disabled': p.disabled ? 'true' : null });
    } else {
      setAttrs(el, { ...common, type: p.htmlType, disabled: p.disabled, name: p.name ?? null, value: p.value ?? null });
    }
  }

  /**
   * Moves focus to the inner button / link.
   * @param {FocusOptions} [options]
   */
  focus(options) {
    this._el?.focus(options);
  }

  click() {
    this._el?.click();
  }
}

EuiButton.define('eui-button');
