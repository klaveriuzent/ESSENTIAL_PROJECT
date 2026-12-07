/*
 * euiComponent(): a Vue 3 component that renders one <eui-*> Web Component.
 *
 * The behaviour (keyboard, popups, forms, a11y) lives in the element; this layer only makes it feel
 * like Vue:
 *   - props: read from the element's `static props`. Plain values (text, numbers, booleans) are
 *     written as attributes, so they are also in the server-rendered HTML (Nuxt); objects, arrays and
 *     functions are set as properties. `class`, `style`, `id`, `aria-*` and other attributes fall
 *     through to the element, which copies class and style onto its root part.
 *   - slots: the default slot is the element's content; a named Vue slot (#title, #extra, a tab key,
 *     ...) is passed as that element slot: each element or component in it gets slot="name", text is
 *     wrapped in a <span slot="name">.
 *   - events: the element's own CustomEvents are emitted again with their detail and the original
 *     event: @change="(detail, event) => ...". event.preventDefault() still works for cancelable ones.
 *     Events of nested elements (a select inside a card) are not taken for the outer one.
 *   - v-model: per component (`models`), e.g. v-model on <EuiInput>, v-model:open on <EuiModal>.
 */
import { Comment, Fragment, Text, cloneVNode, defineComponent, getCurrentInstance, h, ref } from 'vue';

const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (s) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const onName = (event) => `on${camel(event).replace(/^./, (c) => c.toUpperCase())}`;

const BASE_PROPS = { classNames: { type: 'json', attribute: 'class-names' }, styles: { type: 'json' } };
const VUE_TYPES = { boolean: [Boolean, String], string: [String, Number], number: [Number, String], json: null };

/**
 * @typedef {object} ModelConfig
 * @property {string} prop     the Vue prop ('modelValue', 'open', 'activeKey', ...)
 * @property {string} element  the element prop it sets ('value', 'open', 'activeKey', ...)
 * @property {string} event    the element event that carries a new value ('input', 'change', ...)
 * @property {(detail: any) => any} [read]  the new value from the event detail (default: detail.value)
 * @property {string} [lazyEvent]  event used instead with the `.lazy` modifier (fields: 'change')
 * @property {string} [tsType]  TypeScript type of the bound value (scripts/vue-types.mjs)
 * @property {boolean} [controlled]  cancel the element's own change when v-model is bound, so the bound
 *   state alone decides (a checkable tag that would toggle itself)
 */

/**
 * @typedef {object} ComponentConfig
 * @property {string[]} [events]   the element's CustomEvents, emitted again
 * @property {ModelConfig[]} [models]
 * @property {(ctx: { event: CustomEvent, name: string, emit: (name: string, ...args: any[]) => void, bound: (name: string) => boolean }) => void} [handle]
 *   extra handling of an event (modal / drawer closing under v-model:open)
 * @property {(props: Record<string, any>) => Record<string, any>} [mapProps]  last change to the element props
 */

/** Children of a named slot, each marked with slot="name". */
function slotted(name, nodes) {
  const out = [];
  for (const node of nodes) {
    if (node.type === Comment) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      out.push(...slotted(name, /** @type {any[]} */ (node.children)));
    } else if (node.type === Text || typeof node.children === 'string' && typeof node.type === 'symbol') {
      out.push(h('span', { slot: name }, [node]));
    } else {
      out.push(cloneVNode(node, { slot: name }));
    }
  }
  return out;
}

/**
 * @param {string} name   Vue component name, e.g. 'EuiButton'
 * @param {string} tag    custom element name, e.g. 'eui-button'
 * @param {{ props?: Record<string, { type: string, attribute?: string | false, consume?: boolean }> }} Element  the element class
 * @param {ComponentConfig} [config]
 */
export function euiComponent(name, tag, Element, config = {}) {
  const defs = { ...BASE_PROPS, ...(Element.props ?? {}) };
  const models = config.models ?? [];
  const events = config.events ?? [];
  const modelProps = new Set(models.map((m) => m.prop));

  /** @type {Record<string, any>} */
  const props = {};
  for (const [prop, def] of Object.entries(defs)) {
    if (modelProps.has(prop)) continue;
    // default undefined keeps "not given" apart from false, so presets from configure() still apply
    props[prop] = { type: VUE_TYPES[def.type] ?? null, default: undefined };
  }
  for (const m of models) {
    props[m.prop] = { type: null, default: undefined };
    if (m.prop === 'modelValue') props.modelModifiers = { type: Object, default: () => ({}) };
  }

  const emits = [...new Set([...events, ...models.map((m) => `update:${m.prop}`)])];

  const component = defineComponent({
    name,
    props,
    emits,
    setup(p, { slots, emit, expose }) {
      const host = ref(/** @type {HTMLElement | null} */ (null));
      const vm = getCurrentInstance();
      /** True when the parent listens to `name` (incl. v-model's update:x). */
      // Vue keeps listeners on the vnode as onOk / onOpenChange, and v-model:open as onUpdate:open
      const bound = (eventName) => {
        const key = eventName.startsWith('update:') ? `onUpdate:${eventName.slice(7)}` : onName(eventName);
        return (vm?.vnode.props ?? {})[key] != null;
      };
      expose({
        /** the <eui-*> element */
        get el() {
          return host.value;
        },
        focus: (...a) => /** @type {any} */ (host.value)?.focus?.(...a),
        blur: (...a) => /** @type {any} */ (host.value)?.blur?.(...a),
      });

      /** @param {string} eventName */
      const listener = (eventName) => (/** @type {Event} */ event) => {
        // the element's own CustomEvent only: native events of inner parts and events bubbling up from
        // nested <eui-*> elements are not this component's
        if (!(event instanceof CustomEvent) || event.target !== host.value) return;
        const detail = event.detail;
        for (const m of models) {
          const lazy = m.prop === 'modelValue' && p.modelModifiers?.lazy && m.lazyEvent;
          const trigger = lazy ? m.lazyEvent : m.event;
          if (trigger !== eventName) continue;
          const listening = bound(`update:${m.prop}`);
          if (m.controlled && listening && event.cancelable) event.preventDefault();
          emit(`update:${m.prop}`, m.read ? m.read(detail) : detail?.value);
        }
        config.handle?.({ event, name: eventName, emit, bound });
        if (events.includes(eventName)) emit(eventName, detail, event);
      };
      const listeners = {};
      const wanted = new Set([...events, ...models.flatMap((m) => [m.event, m.lazyEvent].filter(Boolean))]);
      for (const e of wanted) listeners[onName(e)] = listener(e);

      return () => {
        /** @type {Record<string, any>} */
        let values = {};
        for (const prop of Object.keys(defs)) if (!modelProps.has(prop) && p[prop] !== undefined) values[prop] = p[prop];
        for (const m of models) if (p[m.prop] !== undefined) values[m.element] = p[m.prop];
        if (config.mapProps) values = config.mapProps(values);

        /** @type {Record<string, any>} */
        const data = { ref: host, ...listeners };
        for (const [prop, value] of Object.entries(values)) {
          const def = defs[prop];
          const attr = def && def.attribute !== false ? def.attribute || kebab(prop) : null;
          const plain = value === null || ['string', 'number', 'boolean'].includes(typeof value);
          if (attr && plain) {
            // ^ forces the attribute; "false" is the element's spelling of an explicit false
            data[`^${attr}`] = value === true ? '' : value === false ? 'false' : value === null ? null : String(value);
          } else {
            data[`.${prop}`] = value;
          }
        }

        const children = [];
        for (const [slot, fn] of Object.entries(slots)) {
          if (!fn) continue;
          const nodes = fn();
          if (slot === 'default') children.push(...nodes);
          else children.push(...slotted(slot, nodes));
        }
        return h(tag, data, children);
      };
    },
  });
  // what the component wraps, for scripts/vue-types.mjs (types) and tooling
  Object.defineProperty(component, '__eui', { value: { tag, defs, models, events } });
  return component;
}
