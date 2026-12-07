/*
 * <eui-drawer>: the Drawer component as a custom element.
 *   <eui-drawer open title="Vendor details" placement="right" size="large">
 *     <eui-button slot="extra" type="primary">Edit</eui-button>
 *     CV Beta Mandiri, office chairs and printer toner.
 *     <div slot="footer">...</div>
 *   </eui-drawer>
 *
 * The overlay (mask and panel) renders into <body> (data-eui-overlay); the element's children move
 * into it (default slot = body, slot="title", slot="extra", slot="footer", slot="close-icon"), and
 * frameworks can keep rendering into the element as usual. Content inside an open drawer is no
 * longer inside a surrounding <form>: give fields a `form` attribute or put the <form> inside.
 *
 * Props (attribute / property): open, title (consumed attribute or slot="title"), placement
 * ('right' default, 'left', 'top', 'bottom'), size ('default' 378px, 'large' 736px), width, height,
 * extra (text, or slot="extra"), footer (text, or slot="footer"), closable, close-icon (a built-in
 * icon name, or "false" to hide the button; slot="close-icon" for any content), mask, mask-closable,
 * keyboard (Esc), z-index, destroy-on-hidden / destroy-on-close, locale (JSON), class-names / styles.
 * Without a mask the page stays usable: no scroll lock, no focus trap, no aria-modal.
 *
 * Parts: root (the panel, role="dialog"), mask, header, close, title, extra, body, footer
 * (data-slot="drawer", "drawer-mask", ...). The host's class / style go to the panel.
 *
 * Events (unlike React, where the app closes the drawer itself, the element closes on its own unless
 * a listener calls preventDefault()):
 *   close              the close button, a click on the mask, Esc. Cancelable.
 *                      detail: { trigger: 'close' | 'mask' | 'escape', originalEvent }
 *   open-change        the element opened or closed itself (show(), close(), the close event). detail: { open }
 *   after-open-change  the open / close animation has finished. detail: { open }
 * Methods: show(), close().
 */
import { DRAWER_DURATION, DRAWER_Z_INDEX, drawerLook } from '@klaveriuzent/essential-ui-core/recipes/drawer.js';
import { MODAL_CLOSE_ICON } from '@klaveriuzent/essential-ui-core/recipes/modal.js';
import { openOverlay } from '@klaveriuzent/essential-ui-core/overlay.js';
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { X } from '@klaveriuzent/essential-ui-core/icons.js';
import { EuiElement } from './base.js';
import { h, setAttrs, setStyle, svgIcon } from './dom.js';
import { icon as builtInIcon } from './icons.js';
import { place } from './portal.js';

let uid = 0;
const SLOTS = ['default', 'title', 'extra', 'footer', 'close-icon'];

export class EuiDrawer extends EuiElement {
  static part = 'drawer';
  static preset = 'Drawer';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    open: { type: 'boolean', default: false },
    title: { type: 'string', consume: true },
    placement: { type: 'string', default: 'right', tsType: "'right' | 'left' | 'top' | 'bottom'" },
    size: { type: 'string', default: 'default', tsType: "'default' | 'large'" },
    width: { type: 'json', tsType: 'number | string' },
    height: { type: 'json', tsType: 'number | string' },
    extra: { type: 'string' },
    footer: { type: 'string' },
    closable: { type: 'boolean', default: true },
    closeIcon: { type: 'json', attribute: 'close-icon', tsType: 'string | boolean | null' },
    mask: { type: 'boolean', default: true },
    maskClosable: { type: 'boolean', attribute: 'mask-closable', default: true },
    keyboard: { type: 'boolean', default: true },
    destroyOnHidden: { type: 'boolean', attribute: 'destroy-on-hidden' },
    destroyOnClose: { type: 'boolean', attribute: 'destroy-on-close' },
    zIndex: { type: 'number', attribute: 'z-index', default: DRAWER_Z_INDEX },
    locale: { type: 'json', tsType: '{ close?: string }' },
  };

  constructor() {
    super();
    this._visible = false;
    this._mounted = false;
    /** @type {(() => void) | null} */
    this._release = null;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this._timer = undefined;
    this._titleId = `eui-drawer-title-${++uid}`;
  }

  /** @param {Record<string, any>} p */
  render(p) {
    const open = !!p.open;
    const opening = open && !this._visible;
    if (opening) {
      clearTimeout(this._timer);
      this._build();
      this._visible = true;
      this._mounted = true;
      if (this._root && this._root.parentNode !== document.body) document.body.append(this._root);
      for (const name of SLOTS) this.slotTarget(name, /** @type {HTMLElement} */ (this._targets?.[name]));
      this._timer = setTimeout(() => this.emit('after-open-change', { open: true }), DRAWER_DURATION);
    } else if (!open && this._visible) {
      this._visible = false;
      this._release?.();
      this._release = null;
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this._afterLeave(), DRAWER_DURATION);
    }
    if (this._root && this._root.isConnected) this._draw(p);
    if (opening) {
      const mask = p.mask !== false;
      this._release = openOverlay(() => this._panel, { onEscape: (e) => this.prop('keyboard') && this._close('escape', e), trapFocus: mask, lockScroll: mask });
    }
  }

  disconnected() {
    clearTimeout(this._timer);
    this._release?.();
    this._release = null;
    this._visible = false;
    this._mounted = false;
    this._root?.remove();
    for (const name of SLOTS) this.slotTarget(name, null);
  }

  /** Opens the drawer (fires open-change). */
  show() {
    this._setOpen(true);
  }

  /** Closes the drawer without a close event (fires open-change). */
  close() {
    this._setOpen(false);
  }

  /** @param {boolean} value */
  _setOpen(value) {
    if (!!this.prop('open') === value) return;
    if (Object.prototype.hasOwnProperty.call(this._own, 'open')) this._own.open = value;
    this.toggleAttribute('open', value);
    this.requestUpdate();
    this.emit('open-change', { open: value });
  }

  _afterLeave() {
    this._mounted = false;
    const p = this.props;
    if (p.destroyOnHidden ?? p.destroyOnClose) {
      this._root?.remove();
      for (const name of SLOTS) this.slotTarget(name, null);
    } else if (this._root) {
      this._draw(p);
    }
    this.emit('after-open-change', { open: false });
  }

  /**
   * @param {'close' | 'mask' | 'escape'} trigger
   * @param {Event} originalEvent
   */
  _close(trigger, originalEvent) {
    if (this.emit('close', { trigger, originalEvent }, { cancelable: true })) this._setOpen(false);
  }

  _build() {
    if (this._root) return;
    const root = h('div', { attrs: { 'data-eui-overlay': '' } });
    /** @type {any} */ (root).euiOwner = this;
    this._root = root;
    this._mask = h('div', { attrs: { 'aria-hidden': 'true' }, on: { click: (e) => this.prop('maskClosable') && this._close('mask', e) } });
    this._panel = h('div');
    this._header = h('div');
    this._closeBtn = h('button', { attrs: { type: 'button' }, on: { click: (e) => this._close('close', e) } });
    this._title = h('div', { attrs: { id: this._titleId } });
    this._extra = h('div');
    this._body = h('div');
    this._footer = h('div');
    this._titleText = document.createTextNode('');
    this._extraText = document.createTextNode('');
    this._footerText = document.createTextNode('');
    for (const n of [root, this._mask, this._panel, this._header, this._closeBtn, this._title, this._extra, this._body, this._footer, this._titleText, this._extraText, this._footerText]) this.mark(n);
    this._targets = { default: this._body, title: this._title, extra: this._extra, footer: this._footer, 'close-icon': this._closeBtn };
  }

  /**
   * A text prop in a part, unless the slot of the same name has content.
   * @param {Element} parent
   * @param {Text} node
   * @param {string | undefined} value
   * @param {boolean} slotted
   */
  _text(parent, node, value, slotted) {
    if (!slotted && value) {
      if (node.data !== value) node.data = value;
      if (node.parentNode !== parent) parent.prepend(node);
    } else node.remove();
  }

  /** @param {Record<string, any>} p */
  _draw(p) {
    const root = /** @type {HTMLElement} */ (this._root);
    const panel = /** @type {HTMLElement} */ (this._panel);
    const header = /** @type {HTMLElement} */ (this._header);
    const closeBtn = /** @type {HTMLButtonElement} */ (this._closeBtn);
    const title = /** @type {HTMLElement} */ (this._title);
    const extra = /** @type {HTMLElement} */ (this._extra);
    const footer = /** @type {HTMLElement} */ (this._footer);
    const part = this.parts(p);
    const texts = this.texts('Drawer', p.locale);
    const mask = p.mask !== false;

    const slottedTitle = this.hasSlotted('title');
    const hasTitle = !!p.title || slottedTitle;
    const slottedExtra = this.hasSlotted('extra');
    const hasExtra = !!p.extra || slottedExtra;
    const slottedFooter = this.hasSlotted('footer');
    const hasFooter = !!p.footer || slottedFooter;
    const showClose = !!p.closable && p.closeIcon !== false && p.closeIcon !== null;
    const look = drawerLook({ visible: this._visible, placement: p.placement, size: p.size, width: p.width, height: p.height });

    setAttrs(root, { class: this._mounted ? null : 'hidden' });
    setStyle(root, { position: 'fixed', inset: 0, zIndex: p.zIndex, pointerEvents: mask ? undefined : 'none', ...themeVars(this.config.theme) });
    place(root, [mask && this._mask, panel], [this._mask]);
    if (mask) this.applyPart(/** @type {HTMLElement} */ (this._mask), part('mask', look.mask));

    this.applyPart(panel, part('root', look.root, look.rootStyle));
    setAttrs(panel, { role: 'dialog', 'aria-modal': mask ? 'true' : null, 'aria-labelledby': hasTitle ? this._titleId : null, tabindex: '-1' });
    const hasHeader = hasTitle || showClose || hasExtra;
    place(panel, [hasHeader && header, this._body, hasFooter && footer], [header, footer]);

    if (hasHeader) {
      this.applyPart(header, part('header', look.header));
      place(header, [showClose && closeBtn, title, hasExtra && extra], [closeBtn, extra]);
      this.applyPart(title, part('title', look.title));
      setAttrs(title, { id: this._titleId });
      this._text(title, /** @type {Text} */ (this._titleText), p.title, slottedTitle);
      if (hasExtra) {
        this.applyPart(extra, part('extra', look.extra));
        this._text(extra, /** @type {Text} */ (this._extraText), p.extra, slottedExtra);
      }
    }

    if (showClose) {
      this.applyPart(closeBtn, part('close', look.close));
      setAttrs(closeBtn, { 'aria-label': texts.close });
      const key = this.hasSlotted('close-icon') ? '' : typeof p.closeIcon === 'string' ? `name:${p.closeIcon}` : 'x';
      if (this._closeKey !== key) {
        this._closeIcon?.remove();
        this._closeIcon = key === '' ? null : key === 'x' ? svgIcon(X, { className: MODAL_CLOSE_ICON }) : builtInIcon(p.closeIcon, { className: MODAL_CLOSE_ICON });
        if (this._closeIcon) closeBtn.prepend(this.mark(this._closeIcon));
        this._closeKey = key;
      }
    }

    this.applyPart(/** @type {HTMLElement} */ (this._body), part('body', look.body));
    if (hasFooter) {
      this.applyPart(footer, part('footer', look.footer));
      this._text(footer, /** @type {Text} */ (this._footerText), p.footer, slottedFooter);
    }
  }
}

EuiDrawer.define('eui-drawer');
