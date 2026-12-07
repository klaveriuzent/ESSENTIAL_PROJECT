/*
 * <eui-config-provider> settings for the elements inside it (the counterpart of React's ConfigProvider):
 *   <eui-config-provider theme='{"primary":"#7c3aed","borderRadius":8}' components='{"Button":{"shape":"round"}}'>
 *     ...
 *   </eui-config-provider>
 * theme sets CSS variables on the provider, so everything inside (popups included, as they read the
 * same variables) follows. Nested providers merge per setting; the props on an element still win.
 */
import { themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { live } from './config.js';
import { setStyle } from './dom.js';

const HAS_DOM = typeof HTMLElement !== 'undefined';
const Base = /** @type {typeof HTMLElement} */ (HAS_DOM ? HTMLElement : class {});

const parse = (v) => {
  if (v === null || v.trim() === '') return undefined;
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
};

export class EuiConfigProvider extends Base {
  static observedAttributes = ['theme', 'components', 'locale', 'component-size'];

  constructor() {
    super();
    /** @type {Record<string, any>} */
    this._own = {};
  }

  /** The provider's settings: { theme, components, locale, componentSize }. */
  get config() {
    return {
      theme: this._own.theme ?? parse(this.getAttribute('theme')),
      components: this._own.components ?? parse(this.getAttribute('components')),
      locale: this._own.locale ?? parse(this.getAttribute('locale')),
      componentSize: this._own.componentSize ?? (this.getAttribute('component-size') || undefined),
    };
  }

  /** @param {Record<string, any> | undefined} v */
  set theme(v) {
    this._own.theme = v;
    this._update();
  }
  get theme() {
    return this.config.theme;
  }
  /** @param {Record<string, any> | undefined} v */
  set components(v) {
    this._own.components = v;
    this._update();
  }
  get components() {
    return this.config.components;
  }
  /** @param {Record<string, any> | undefined} v */
  set locale(v) {
    this._own.locale = v;
    this._update();
  }
  get locale() {
    return this.config.locale;
  }
  /** @param {'small'|'middle'|'large'|undefined} v */
  set componentSize(v) {
    this._own.componentSize = v;
    this._update();
  }
  get componentSize() {
    return this.config.componentSize;
  }

  connectedCallback() {
    this.setAttribute('data-eui-host', '');
    this._update();
  }

  attributeChangedCallback() {
    this._update();
  }

  _update() {
    if (!this.isConnected) return;
    const lang = this.config.locale?.global?.lang;
    if (lang) this.setAttribute('lang', lang);
    setStyle(this, this.config.theme ? themeVars(this.config.theme) : null);
    for (const el of live) if (this.contains(el)) /** @type {any} */ (el).requestUpdate?.();
  }
}

export function defineConfigProvider() {
  if (HAS_DOM && typeof customElements !== 'undefined' && !customElements.get('eui-config-provider')) customElements.define('eui-config-provider', EuiConfigProvider);
}

defineConfigProvider();
