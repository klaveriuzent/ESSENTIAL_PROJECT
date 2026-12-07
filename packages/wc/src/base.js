/*
 * Base class of every <eui-*> element.
 *
 * Light DOM, no shadow root: the app's Tailwind classes, `classNames`, data-slot selectors and plain
 * CSS reach every part, like in the React components.
 *
 * Host and root: the <eui-*> host itself takes no room (display: contents, from host.css). Its
 * `class` and `style` are mirrored onto the root part, so <eui-button class="w-full"> works like
 * className in React, also when a framework changes the class later.
 *
 * Content: children written inside the element are "slotted" into the right part (the label of a
 * button, the body of a card; children with slot="title" go to the title, and so on). Frameworks
 * keep references to those nodes and insert, move and remove them later, so the host's
 * appendChild / insertBefore / removeChild / replaceChild / textContent are redirected to the slot
 * the node belongs to, and changes made through the nodes themselves (node.after(), node.remove())
 * are picked up by a MutationObserver. Angular, Vue, Svelte, Blazor and server-rendered pages can all
 * render content into the elements.
 *
 * Props: declared in `static props` ({ name: { type, attribute?, default? } }). Each one is both an
 * attribute (kebab-case) and a property; a property set from JS wins over the attribute. JSON props
 * (options, columns, classNames, ...) also accept a JSON string attribute, handy in Razor pages.
 * A preset from configure() / <eui-config-provider> sits under them.
 */
import { mergeProps, slots as partHelpers } from '@klaveriuzent/essential-ui-core/slots.js';
import { mergeLocale } from '@klaveriuzent/essential-ui-core/locale/merge.js';
import { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';
import { configFor, live } from './config.js';
import { applyPart } from './dom.js';

/**
 * @typedef {'boolean'|'string'|'number'|'json'} PropType
 * @typedef {{ type: PropType, attribute?: string | false, default?: any, consume?: boolean, tsType?: string }} PropDef
 *   consume: the attribute is read and then removed from the host (for names that are also global
 *   HTML attributes, such as title, which would otherwise show the browser's own tooltip);
 *   tsType: the TypeScript type written to types/elements.d.ts (scripts/wc-types.mjs)
 */

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** @type {Record<PropType, (value: string | null) => any>} */
const PARSE = {
  boolean: (v) => (v === null ? undefined : v !== 'false'),
  string: (v) => (v === null ? undefined : v),
  number: (v) => (v === null || v.trim() === '' ? undefined : Number(v)),
  json: (v) => {
    if (v === null || v.trim() === '') return undefined;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  },
};

const BASE_PROPS = {
  classNames: { type: 'json', attribute: 'class-names' },
  styles: { type: 'json' },
};

// Importing must also work where there is no DOM (server rendering in Angular, SvelteKit, Nuxt or
// .NET prerendering): the classes are then defined on a stand-in and never registered.
const HAS_DOM = typeof HTMLElement !== 'undefined' && typeof Node !== 'undefined';
const Base = /** @type {typeof HTMLElement} */ (HAS_DOM ? HTMLElement : class {});

/** The native node methods, so the redirected ones on the host can still reach them. */
const native = HAS_DOM
  ? {
      appendChild: Node.prototype.appendChild,
      insertBefore: Node.prototype.insertBefore,
      removeChild: Node.prototype.removeChild,
      replaceChild: Node.prototype.replaceChild,
    }
  : /** @type {any} */ ({});

export class EuiElement extends Base {
  /** @type {Record<string, PropDef>} */
  static props = {};
  /** data-slot name of the root part, e.g. 'button' */
  static part = '';
  /** key of the component in configure({ components }), e.g. 'Button' */
  static preset = '';
  /** keys whose presets sit under `preset`, nearest first, e.g. ['Input'] for 'Input.Password' */
  static basePresets = /** @type {string[]} */ ([]);

  static get observedAttributes() {
    const all = { ...BASE_PROPS, ...this.props };
    return ['class', 'style', ...Object.entries(all).filter(([, d]) => d.attribute !== false).map(([n, d]) => d.attribute || kebab(n))];
  }

  /**
   * Registers the element (once) and creates its property accessors.
   * @param {string} tag
   */
  static define(tag) {
    const all = { ...BASE_PROPS, ...this.props };
    for (const name of Object.keys(all)) {
      if (Object.prototype.hasOwnProperty.call(this.prototype, name)) continue;
      Object.defineProperty(this.prototype, name, {
        configurable: true,
        get() {
          return this.prop(name);
        },
        set(value) {
          this._own[name] = value;
          this.requestUpdate();
        },
      });
    }
    if (HAS_DOM && typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, this);
  }

  constructor() {
    super();
    /** values set as properties */
    this._own = /** @type {Record<string, any>} */ ({});
    /** values read from consumed attributes */
    this._consumed = /** @type {Record<string, any>} */ ({});
    /** slot name -> { nodes, target } */
    this._slotMap = /** @type {Map<string, { nodes: Node[], target: Element | null }>} */ (new Map());
    /** nodes the element made itself */
    this._managed = new WeakSet();
    /** parts the element removed itself (their removal is not a reason to render again) */
    this._dropped = new WeakSet();
    /** where content waits while its slot has no target */
    this._holder = document.createDocumentFragment();
    this._ready = false;
    this._queued = false;
    /** @type {Promise<void> | null} */
    this._pending = null;
    this._internal = 0;
  }

  connectedCallback() {
    if (!this.hasAttribute('data-eui-host')) this.setAttribute('data-eui-host', '');
    live.add(this);
    if (!this._ready) {
      // Properties set before the element was defined (a framework rendered it before this script
      // loaded) are own properties of the instance that hide the class accessors: move them over.
      const all = { ...BASE_PROPS, .../** @type {typeof EuiElement} */ (this.constructor).props };
      for (const name of Object.keys(all)) {
        if (!Object.prototype.hasOwnProperty.call(this, name)) continue;
        const value = /** @type {any} */ (this)[name];
        delete (/** @type {any} */ (this)[name]);
        /** @type {any} */ (this)[name] = value;
      }
      // first connection: take the children written inside the element
      const initial = [...this.childNodes].filter((n) => !this._managed.has(n));
      this._ready = true;
      for (const n of initial) this._assign(n, null);
      this._observer = new MutationObserver((records) => this._onMutations(records));
    }
    this._consumeAttributes();
    this.requestUpdate();
    this.connected?.();
  }

  disconnectedCallback() {
    live.delete(this);
    this.disconnected?.();
  }

  /** @param {string} name */
  attributeChangedCallback(name) {
    if (this._internal) return;
    const def = this._defForAttribute(name);
    if (def?.[1].consume && this.hasAttribute(name)) this._consumeAttributes();
    this.requestUpdate();
  }

  // ---------- props

  /** @param {string} attr */
  _defForAttribute(attr) {
    const all = { ...BASE_PROPS, .../** @type {typeof EuiElement} */ (this.constructor).props };
    return Object.entries(all).find(([n, d]) => (d.attribute || kebab(n)) === attr);
  }

  _consumeAttributes() {
    const { props } = /** @type {typeof EuiElement} */ (this.constructor);
    for (const [name, def] of Object.entries(props)) {
      if (!def.consume) continue;
      const attr = def.attribute || kebab(name);
      if (!this.hasAttribute(attr)) continue;
      this._consumed[name] = PARSE[def.type](this.getAttribute(attr));
      this._internal++;
      this.removeAttribute(attr);
      this._internal--;
    }
  }

  /**
   * One prop: the property value, else the attribute, else the preset, else the default.
   * @param {string} name
   */
  prop(name) {
    return this.props[name];
  }

  /** All props, with the preset from configure() / <eui-config-provider> under them. */
  get props() {
    const C = /** @type {typeof EuiElement} */ (this.constructor);
    const all = { ...BASE_PROPS, ...C.props };
    /** @type {Record<string, any>} */
    const own = {};
    for (const [name, def] of Object.entries(all)) {
      let value = Object.prototype.hasOwnProperty.call(this._own, name) ? this._own[name] : undefined;
      if (value === undefined && def.attribute !== false) value = def.consume ? this._consumed[name] : PARSE[def.type](this.getAttribute(def.attribute || kebab(name)));
      if (value !== undefined) own[name] = value;
    }
    const cls = this.getAttribute('class');
    if (cls) own.className = cls;
    const style = this._hostStyle();
    if (style) own.style = style;
    const config = configFor(this);
    const preset = C.basePresets.reduce((acc, key) => mergeProps(config.components[key], acc ?? {}), C.preset ? config.components[C.preset] : undefined);
    const merged = mergeProps(preset, own);
    for (const [name, def] of Object.entries(all)) if (merged[name] === undefined && def.default !== undefined) merged[name] = def.default;
    return merged;
  }

  /** The settings that apply to this element (global configure() plus surrounding providers). */
  get config() {
    return configFor(this);
  }

  /**
   * A component's texts: the English defaults (enUS[name] from the core package), then the locale
   * from configure() / <eui-config-provider>, then the element's own `locale` prop.
   * @param {string} [name]  component name; defaults to the element's preset key
   * @param {Record<string, any>} [own]
   * @returns {Record<string, any>}
   */
  texts(name = /** @type {typeof EuiElement} */ (this.constructor).preset, own = undefined) {
    return mergeLocale(/** @type {Record<string, any>} */ (enUS)[name], this.config.locale[name], own);
  }

  _hostStyle() {
    const s = this.style;
    if (!s || !s.length) return undefined;
    /** @type {Record<string, string>} */
    const out = {};
    for (let i = 0; i < s.length; i++) out[s[i]] = s.getPropertyValue(s[i]);
    return out;
  }

  // ---------- rendering

  /** Schedules a render (batched in a microtask). */
  requestUpdate() {
    if (this._queued) return;
    this._queued = true;
    this._pending = Promise.resolve().then(() => {
      this._queued = false;
      if (this.isConnected) this._render();
    });
  }

  /** Resolves after the pending render. */
  get updateComplete() {
    return this._pending ?? Promise.resolve();
  }

  _render() {
    this._internal++;
    try {
      this.render(this.props);
    } finally {
      this._internal--;
    }
  }

  /**
   * Draws the element. Subclasses keep references to the elements they made and update them, so
   * focus and the slotted content stay where they are.
   * @param {Record<string, any>} _props
   */
  render(_props) {}

  /**
   * Part helper for this render: part(name, baseClass, baseStyle) -> { 'data-slot', className, style }.
   * @param {Record<string, any>} props
   */
  parts(props) {
    return partHelpers(/** @type {typeof EuiElement} */ (this.constructor).part, props);
  }

  /**
   * Applies a part's data-slot / class / style to an element.
   * @param {HTMLElement} el
   * @param {ReturnType<ReturnType<typeof partHelpers>>} part
   */
  applyPart(el, part) {
    applyPart(el, part);
  }

  /**
   * Adds an element the component made itself to the host (at the end, or before `ref`).
   * @param {Node} node
   * @param {Node | null} [ref]
   */
  own(node, ref = null) {
    this._managed.add(node);
    if (node.parentNode !== this || (ref && node.nextSibling !== ref)) native.insertBefore.call(this, node, ref && ref.parentNode === this ? ref : null);
    return node;
  }

  /**
   * Removes an element the component made itself.
   * @param {Node | null | undefined} node
   */
  drop(node) {
    if (!node?.parentNode) return;
    this._dropped.add(node);
    native.removeChild.call(node.parentNode, node);
  }

  /**
   * Marks a node as made by the component (when it is placed somewhere other than the host).
   * @template {Node} T
   * @param {T} node
   * @returns {T}
   */
  mark(node) {
    this._managed.add(node);
    return node;
  }

  /**
   * Fires a bubbling, composed CustomEvent. Returns false when a listener called preventDefault().
   * @param {string} name
   * @param {any} [detail]
   * @param {{ cancelable?: boolean }} [options]
   */
  emit(name, detail, { cancelable = false } = {}) {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
  }

  // ---------- slotted content

  /** @param {string} name */
  _slot(name) {
    let s = this._slotMap.get(name);
    if (!s) {
      s = { nodes: [], target: null };
      this._slotMap.set(name, s);
    }
    return s;
  }

  /** @param {Node} node */
  _slotNameOf(node) {
    return (node.nodeType === 1 && /** @type {Element} */ (node).getAttribute('slot')) || 'default';
  }

  /** @param {Node} node */
  _findSlot(node) {
    for (const [name, s] of this._slotMap) if (s.nodes.includes(node)) return /** @type {const} */ ([name, s]);
    return null;
  }

  /**
   * The content nodes of a slot that are still the element's (not removed by the app).
   * @param {string} [name]
   */
  slotted(name = 'default') {
    const s = this._slotMap.get(name);
    if (!s) return [];
    s.nodes = s.nodes.filter((n) => n.parentNode === this._holder || (s.target && n.parentNode === s.target));
    return s.nodes;
  }

  /**
   * True when a slot holds an element or non-blank text.
   * @param {string} [name]
   */
  hasSlotted(name = 'default') {
    return this.slotted(name).some((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent?.trim()));
  }

  /**
   * Sets the element the content of slot `name` lives in (null: the content waits, out of the page).
   * Existing content moves there in order.
   * @param {string} name
   * @param {Element | null} target
   */
  slotTarget(name, target) {
    const s = this._slot(name);
    const nodes = this.slotted(name);
    if (s.target === target) return;
    s.target = target;
    for (const n of nodes) native.appendChild.call(target ?? this._holder, n);
    this._observeTargets();
  }

  _observeTargets() {
    if (!this._observer) return;
    this._observer.disconnect();
    for (const s of this._slotMap.values()) if (s.target) this._observer.observe(s.target, { childList: true });
    this._observer.observe(this, { childList: true });
  }

  /**
   * Puts `node` in its slot, before `ref` (a node of the same slot) or at the end.
   * @param {Node} node
   * @param {Node | null} ref
   */
  _assign(node, ref) {
    if (node.nodeType === 11) {
      for (const child of [...node.childNodes]) this._assign(child, ref);
      return;
    }
    const prev = this._findSlot(node);
    if (prev) prev[1].nodes.splice(prev[1].nodes.indexOf(node), 1);
    const s = this._slot(this._slotNameOf(node));
    let at = ref ? s.nodes.indexOf(ref) : -1;
    if (at < 0) at = s.nodes.length;
    s.nodes.splice(at, 0, node);
    const parent = s.target ?? this._holder;
    const next = s.nodes.slice(at + 1).find((n) => n.parentNode === parent) ?? null;
    native.insertBefore.call(parent, node, next);
    // content added through the host: the parts around it may change (a label appears)
    if (this._ready) this.requestUpdate();
  }

  /** @param {MutationRecord[]} records */
  _onMutations(records) {
    let changed = false;
    for (const r of records) {
      // nodes that ended up directly in the host, or next to slotted nodes in a target
      for (const n of r.addedNodes) {
        if (this._managed.has(n) || this._findSlot(n)) continue;
        if (r.target === this) {
          this._assign(n, null);
          changed = true;
        } else {
          for (const [name, s] of this._slotMap) {
            if (s.target !== r.target) continue;
            const s2 = this._slot(name);
            const siblings = [...r.target.childNodes];
            const nextOwned = siblings.slice(siblings.indexOf(/** @type {ChildNode} */ (n)) + 1).find((x) => s2.nodes.includes(x));
            s2.nodes.splice(nextOwned ? s2.nodes.indexOf(nextOwned) : s2.nodes.length, 0, n);
            changed = true;
          }
        }
      }
      // a part the component made was removed by someone else (e.g. textContent on the host)
      for (const n of r.removedNodes) {
        if (this._dropped.has(n)) this._dropped.delete(n);
        else if (this._managed.has(n) && r.target === this) changed = true;
        // slotted content removed by the app: the parts around it may change (an empty label goes)
        else if (r.target !== this && this._findSlot(n) && n.parentNode !== r.target) changed = true;
      }
    }
    if (changed) this.requestUpdate();
  }

  // ---------- redirected node methods (frameworks render content through these)

  /**
   * @template {Node} T
   * @param {T} node
   * @returns {T}
   */
  appendChild(node) {
    if (!this._ready || this._internal || this._managed.has(node)) return native.appendChild.call(this, node);
    this._assign(node, null);
    return node;
  }

  /**
   * @template {Node} T
   * @param {T} node
   * @param {Node | null} ref
   * @returns {T}
   */
  insertBefore(node, ref) {
    if (!this._ready || this._internal || this._managed.has(node)) return native.insertBefore.call(this, node, ref && ref.parentNode === this ? ref : null);
    if (ref && this._managed.has(ref)) ref = null;
    this._assign(node, ref && this._findSlot(ref) ? ref : null);
    return node;
  }

  /**
   * @template {Node} T
   * @param {T} node
   * @returns {T}
   */
  removeChild(node) {
    const found = this._findSlot(node);
    if (found) {
      found[1].nodes.splice(found[1].nodes.indexOf(node), 1);
      if (node.parentNode) native.removeChild.call(node.parentNode, node);
      this.requestUpdate();
      return node;
    }
    return native.removeChild.call(this, node);
  }

  /**
   * @template {Node} T
   * @param {Node} node
   * @param {T} old
   * @returns {T}
   */
  replaceChild(node, old) {
    if (this._findSlot(old)) {
      this.insertBefore(node, old);
      this.removeChild(old);
      return old;
    }
    return native.replaceChild.call(this, node, old);
  }

  get textContent() {
    return super.textContent;
  }

  set textContent(value) {
    if (!this._ready) {
      super.textContent = value;
      return;
    }
    for (const n of [...this.slotted('default')]) this.removeChild(n);
    if (value) this._assign(document.createTextNode(String(value)), null);
  }
}
