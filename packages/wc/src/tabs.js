/*
 * <eui-tabs>: the Tabs component as a custom element.
 *   <eui-tabs items='[{"key":"general","label":"General"},{"key":"items","label":"Items","icon":"list"}]'>
 *     <div slot="general">Requester, cost center, ...</div>
 *     <div slot="items">Office chairs, printer toner, ...</div>
 *     <eui-button slot="extra" size="small">Export</eui-button>
 *   </eui-tabs>
 * Props: items (JSON: [{ key, label, children?, icon?, disabled?, closable?, className?, style?,
 * classNames? { tab, panel }, styles? { tab, panel } }], icon = built-in icon name, children = plain
 * text panel content), active-key (controlled: the tabs show this key and only report clicks),
 * default-active-key, type ('pills' default | 'line' | 'card' | 'editable-card' | 'segmented'), size,
 * tab-position, centered, hide-add, destroy-on-hidden (or destroy-inactive-tab-pane), indicator (JSON,
 * false | { size, align }), locale (JSON, { close, tab, add }).
 * Panel content: children with slot="<item key>" go into that item's panel (recommended for server
 * rendered pages). Every panel is in the page and inactive ones are `hidden`, so fields inside keep
 * their values and are posted with their form. destroy-on-hidden takes the content of inactive panels
 * out of the page instead (it is kept and comes back when its tab is chosen again).
 * Slots: slot="extra" or slot="extra-right" (right of the tab bar), slot="extra-left"
 * (tabBarExtraContent { left, right }). Item keys named like these slots are not available.
 * Parts: root, nav, list, item, tab, indicator, extra, add, remove, panels, panel
 * (data-slot="tabs", "tabs-nav", ...); the active tab and its item carry data-active.
 * Keyboard: arrow keys move to the previous / next enabled tab (wrapping), Home / End to the first /
 * last, and the moved-to tab is chosen and focused.
 * Events:
 *   `change`     detail { activeKey }: another tab was chosen (onChange)
 *   `tab-click`  detail { key }: an enabled tab was clicked, also the active one
 *   `edit`       detail { targetKey, action: 'add' | 'remove' } (onEdit, editable-card): the + or ×
 *                was pressed. The app adds or removes the item; closing the active tab first moves to
 *                its neighbour (with a `change`).
 */
import {
  TABS_PARTS,
  tabsAddClass,
  tabsExtraClass,
  tabsIndicatorClass,
  tabsInkStyle,
  tabsItemClass,
  tabsKeyTarget,
  tabsListClass,
  tabsMode,
  tabsNavClass,
  tabsNeighbour,
  tabsPanelsClass,
  tabsRootClass,
  tabsTabClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { Plus, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { EuiElement } from './base.js';
import { h, setAttrs, setStyle, svgIcon } from './dom.js';
import { icon as builtInIcon } from './icons.js';

let uid = 0;

/**
 * Puts `kids` into `parent` in this order and takes out the elements of `all` that are not in `kids`.
 * @param {HTMLElement} parent
 * @param {HTMLElement[]} kids
 * @param {(HTMLElement | null | undefined)[]} all
 */
function arrange(parent, kids, all) {
  for (const k of all) if (k && !kids.includes(k) && k.parentNode === parent) parent.removeChild(k);
  kids.forEach((k, i) => {
    if (parent.children[i] !== k) parent.insertBefore(k, parent.children[i] ?? null);
  });
}

/** Joins style layers, or undefined when there is none. */
const joinStyles = (/** @type {any[]} */ ...layers) => {
  const set = layers.filter(Boolean);
  return set.length ? Object.assign({}, ...set) : undefined;
};

/**
 * @typedef {object} TabsItem
 * @property {string} key
 * @property {string} [label]
 * @property {string} [children]
 * @property {string} [icon]
 * @property {boolean} [disabled]
 * @property {boolean} [closable]
 * @property {string} [className]
 * @property {Record<string, string | number>} [style]
 * @property {{ tab?: string, panel?: string }} [classNames]
 * @property {{ tab?: Record<string, string | number>, panel?: Record<string, string | number> }} [styles]
 */

/**
 * @typedef {object} TabParts
 * @property {HTMLElement} item
 * @property {HTMLButtonElement} tab
 * @property {HTMLElement} remove
 * @property {HTMLElement} panel
 * @property {Text} panelText
 * @property {string} [iconName]
 * @property {Element | null} [iconEl]
 */

export class EuiTabs extends EuiElement {
  static part = 'tabs';
  static preset = 'Tabs';
  /** @type {Record<string, import('./base.js').PropDef>} */
  static props = {
    items: {
      type: 'json',
      default: [],
      tsType:
        'Array<{ key: string; label?: string; children?: string; icon?: string; disabled?: boolean; closable?: boolean; className?: string; style?: Record<string, string | number>; classNames?: { tab?: string; panel?: string }; styles?: { tab?: Record<string, string | number>; panel?: Record<string, string | number> } }>',
    },
    activeKey: { type: 'string', attribute: 'active-key' },
    defaultActiveKey: { type: 'string', attribute: 'default-active-key' },
    type: { type: 'string', default: 'pills', tsType: "'pills' | 'line' | 'card' | 'editable-card' | 'segmented'" },
    size: { type: 'string', default: 'middle', tsType: "'large' | 'middle' | 'small'" },
    tabPosition: { type: 'string', attribute: 'tab-position', default: 'top', tsType: "'top' | 'left' | 'right' | 'bottom'" },
    centered: { type: 'boolean', default: false },
    hideAdd: { type: 'boolean', attribute: 'hide-add', default: false },
    destroyOnHidden: { type: 'boolean', attribute: 'destroy-on-hidden' },
    destroyInactiveTabPane: { type: 'boolean', attribute: 'destroy-inactive-tab-pane' },
    indicator: { type: 'json', tsType: "false | { size?: number; align?: 'start' | 'center' | 'end' }" },
    locale: { type: 'json', tsType: '{ close?: string | ((label: string) => string); tab?: string; add?: string }' },
  };

  constructor() {
    super();
    this._id = `eui-tabs-${++uid}`;
    /** @type {string | undefined} active key while `active-key` is not set */
    this._current = undefined;
    /** @type {Map<string, TabParts>} */
    this._tabs = new Map();
    /** @type {{ left?: number, width?: number, top?: number, height?: number } | null} */
    this._ink = null;
  }

  connected() {
    if (typeof ResizeObserver !== 'undefined' && !this._resize) this._resize = new ResizeObserver(() => this._measure());
  }

  disconnected() {
    this._resize?.disconnect();
    this._observed = null;
  }

  /** @returns {TabsItem[]} */
  get _items() {
    const items = this.prop('items');
    return Array.isArray(items) ? items.filter((i) => i && i.key != null).map((i) => ({ ...i, key: String(i.key) })) : [];
  }

  /** The key of the active tab (the first enabled one when the key is unknown). */
  get _activeKey() {
    const items = this._items;
    const firstKey = items.find((i) => !i.disabled)?.key;
    const own = this.prop('activeKey');
    const current = own !== undefined ? own : (this._current ?? this.prop('defaultActiveKey') ?? firstKey);
    return items.some((i) => i.key === current) ? current : firstKey;
  }

  /** @param {string} key */
  _select(key) {
    if (key === this._activeKey) return;
    if (this.prop('activeKey') === undefined) this._current = key;
    this.emit('change', { activeKey: key });
    this.requestUpdate();
  }

  /** @param {string} key */
  _remove(key) {
    if (key === this._activeKey) {
      const neighbour = tabsNeighbour(this._items, key);
      if (neighbour) this._select(neighbour.key);
    }
    this.emit('edit', { targetKey: key, action: 'remove' });
  }

  /** @param {KeyboardEvent} e */
  _onKeyDown(e) {
    const target = tabsKeyTarget(this._items, this._activeKey, e.key);
    if (!target) return;
    e.preventDefault();
    this._select(target.key);
    this._tabs.get(target.key)?.tab.focus();
  }

  /** @param {string} key */
  _parts(key) {
    let t = this._tabs.get(key);
    if (!t) {
      const tab = /** @type {HTMLButtonElement} */ (
        h('button', {
          attrs: { type: 'button', role: 'tab' },
          on: {
            click: () => {
              this.emit('tab-click', { key });
              this._select(key);
            },
          },
        })
      );
      const remove = h('button', { attrs: { type: 'button' }, on: { click: () => this._remove(key) } }, [svgIcon(X, { className: TABS_PARTS.removeIcon })]);
      const panel = h('div', { attrs: { role: 'tabpanel' } });
      t = { item: h('div', {}, [tab]), tab, remove, panel, panelText: this.mark(document.createTextNode('')) };
      this._tabs.set(key, t);
    }
    return t;
  }

  /** Line type: places the ink bar under / next to the active tab and scrolls it into view. */
  _measure() {
    const list = this._list;
    const el = this._tabs.get(this._activeKey ?? '')?.tab;
    if (!list || !el || !el.isConnected || tabsMode(this.prop('type'), this.prop('tabPosition')).noInk) return;
    const vertical = this.prop('tabPosition') === 'left' || this.prop('tabPosition') === 'right';
    const a = el.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    const ink = vertical ? { top: a.top - b.top + list.scrollTop, height: el.offsetHeight } : { left: a.left - b.left + list.scrollLeft, width: el.offsetWidth };
    const prev = this._ink;
    if (!prev || Object.entries(ink).some(([k, v]) => /** @type {any} */ (prev)[k] !== v)) {
      this._ink = ink;
      this.requestUpdate();
    }
  }

  /** Brings the active tab into view inside the tab strip only (not the page). */
  _scrollIntoList() {
    const list = this._list;
    const el = this._tabs.get(this._activeKey ?? '')?.tab;
    if (!list || !el) return;
    const vertical = this.prop('tabPosition') === 'left' || this.prop('tabPosition') === 'right';
    const a = el.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    if (vertical) {
      if (a.top < b.top) list.scrollTop -= b.top - a.top;
      else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
    } else if (a.left < b.left) list.scrollLeft -= b.left - a.left;
    else if (a.right > b.right) list.scrollLeft += a.right - b.right;
  }

  /** @param {Record<string, any>} p */
  render(p) {
    if (!this._root) {
      this._root = h('div');
      this._nav = h('div');
      this._list = h('div', { attrs: { role: 'tablist' }, on: { keydown: (e) => this._onKeyDown(/** @type {KeyboardEvent} */ (e)) } });
      this._indicator = h('span', { attrs: { 'aria-hidden': 'true' } });
      this._add = h('button', { attrs: { type: 'button' }, on: { click: () => this.emit('edit', { targetKey: undefined, action: 'add' }) } }, [svgIcon(Plus, { className: TABS_PARTS.addIcon })]);
      this._extraLeft = h('div');
      this._extraRight = h('div');
      this._panels = h('div');
      this.own(this._root);
      this.slotTarget('extra-left', this._extraLeft);
    }
    const part = this.parts(p);
    const items = this._items;
    const activeKey = this._activeKey;
    const { type, size, tabPosition } = p;
    const { vertical, noInk } = tabsMode(type, tabPosition);
    const destroy = p.destroyOnHidden ?? p.destroyInactiveTabPane;
    const texts = this.texts('Tabs', p.locale);

    // extra content: slot="extra" and slot="extra-right" both go right
    const rightName = this.hasSlotted('extra-right') ? 'extra-right' : 'extra';
    this.slotTarget(rightName, this._extraRight);
    this.slotTarget(rightName === 'extra' ? 'extra-right' : 'extra', null);
    const hasLeft = this.hasSlotted('extra-left');
    const hasRight = this.hasSlotted(rightName);
    if (hasLeft) this.applyPart(this._extraLeft, part('extra', tabsExtraClass('left', vertical)));
    if (hasRight) this.applyPart(this._extraRight, part('extra', tabsExtraClass('right', vertical)));

    // tabs
    for (const [key, t] of this._tabs) {
      if (items.some((i) => i.key === key)) continue;
      this.slotTarget(key, null);
      t.item.remove();
      t.panel.remove();
      this._tabs.delete(key);
    }
    const boxes = items.map((item) => {
      const t = this._parts(item.key);
      const active = item.key === activeKey;
      const closable = type === 'editable-card' && item.closable !== false;
      this.applyPart(t.item, part('item', tabsItemClass({ type, tabPosition, active })));
      setAttrs(t.item, { 'data-active': active || null });

      // tab button: icon + label
      const tab = t.tab;
      tab.setAttribute('data-slot', 'tabs-tab');
      tab.className = tw(part.cls('tab', tabsTabClass({ type, size, active, closable })), item.classNames?.tab, item.className);
      setStyle(tab, joinStyles(part.sty('tab'), item.styles?.tab, item.style));
      setAttrs(tab, {
        id: `${this._id}-tab-${item.key}`,
        'aria-selected': String(active),
        'aria-controls': `${this._id}-panel-${item.key}`,
        'data-active': active || null,
        tabindex: active ? '0' : '-1',
        disabled: !!item.disabled,
      });
      if (t.iconName !== item.icon) {
        t.iconEl?.remove();
        t.iconEl = item.icon ? builtInIcon(item.icon) : null;
        t.iconName = item.icon;
      }
      const label = item.label ?? '';
      const kids = /** @type {Node[]} */ (t.iconEl ? [t.iconEl] : []);
      if (label) kids.push(tab.lastChild?.nodeType === 3 && tab.lastChild.textContent === label ? tab.lastChild : document.createTextNode(label));
      if (kids.length !== tab.childNodes.length || kids.some((k, i) => tab.childNodes[i] !== k)) tab.replaceChildren(...kids);

      // × of editable-card tabs
      if (closable) {
        const close = texts.close;
        this.applyPart(t.remove, part('remove', TABS_PARTS.remove));
        t.remove.setAttribute('aria-label', typeof close === 'function' ? close(item.label ? label : texts.tab) : String(close));
        if (t.remove.parentNode !== t.item) t.item.append(t.remove);
      } else t.remove.remove();
      return t.item;
    });

    // ink bar of the line type
    const inkStyle = tabsInkStyle(this._ink, p.indicator, vertical);
    const showInk = !noInk && p.indicator !== false && !!inkStyle;
    if (showInk) this.applyPart(this._indicator, part('indicator', tabsIndicatorClass(tabPosition), /** @type {any} */ (inkStyle)));
    arrange(this._list, showInk ? [...boxes, this._indicator] : boxes, [...[...this._tabs.values()].map((t) => t.item), this._indicator]);
    this.applyPart(this._list, part('list', tabsListClass({ type, tabPosition, centered: p.centered })));
    this._list.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');

    // tab bar
    const showAdd = type === 'editable-card' && !p.hideAdd;
    if (showAdd) {
      this.applyPart(this._add, part('add', tabsAddClass(vertical)));
      this._add.setAttribute('aria-label', texts.add);
    }
    this.applyPart(this._nav, part('nav', tabsNavClass({ type, tabPosition })));
    const navKids = [hasLeft ? this._extraLeft : null, this._list, showAdd ? this._add : null, hasRight ? this._extraRight : null].filter((x) => !!x);
    arrange(this._nav, /** @type {HTMLElement[]} */ (navKids), [this._extraLeft, this._add, this._extraRight]);

    // panels: content from slot="<key>", else the item's text
    const panels = [];
    for (const item of items) {
      const t = /** @type {TabParts} */ (this._tabs.get(item.key));
      const active = item.key === activeKey;
      const shown = active || !destroy;
      this.slotTarget(item.key, shown ? t.panel : null);
      if (!shown) continue;
      const slotted = this.hasSlotted(item.key);
      t.panelText.data = slotted ? '' : String(item.children ?? '');
      if (slotted || !t.panelText.data) t.panelText.remove();
      else if (t.panelText.parentNode !== t.panel) t.panel.prepend(t.panelText);
      t.panel.setAttribute('data-slot', 'tabs-panel');
      t.panel.className = tw(part.cls('panel', TABS_PARTS.panel), item.classNames?.panel);
      setStyle(t.panel, joinStyles(part.sty('panel'), item.styles?.panel));
      setAttrs(t.panel, {
        id: `${this._id}-panel-${item.key}`,
        'aria-labelledby': `${this._id}-tab-${item.key}`,
        hidden: !active,
        tabindex: '0',
      });
      panels.push(t.panel);
    }
    arrange(this._panels, panels, [...this._tabs.values()].map((t) => t.panel));
    this.applyPart(this._panels, part('panels', tabsPanelsClass(tabPosition)));

    this.applyPart(this._root, part('root', tabsRootClass(vertical)));
    arrange(this._root, tabPosition === 'bottom' || tabPosition === 'right' ? [this._panels, this._nav] : [this._nav, this._panels], []);

    // line type: measure the ink bar once the layout is there, and again when sizes change
    const activeTab = this._tabs.get(activeKey ?? '')?.tab ?? null;
    if (this._resize && !noInk && this._observed !== activeTab) {
      this._resize.disconnect();
      this._resize.observe(this._list);
      if (activeTab) this._resize.observe(activeTab);
      this._observed = activeTab;
    }
    const key = `${activeKey}|${type}|${tabPosition}|${size}|${items.length}`;
    if (this._measuredKey !== key) {
      this._measuredKey = key;
      if (!noInk) {
        this._measure();
        this._scrollIntoList();
      }
    }
  }

  /**
   * Moves focus to the active tab.
   * @param {FocusOptions} [options]
   */
  focus(options) {
    this._tabs.get(this._activeKey ?? '')?.tab.focus(options);
  }
}

EuiTabs.define('eui-tabs');
