/*
 * Helpers for elements that draw an overlay in <body> (eui-modal, eui-drawer): ordering the parts
 * inside a container and passing props to inner elements such as the default footer buttons.
 */

/** Props last given to an inner element, so removed ones can be reset. */
const given = new WeakMap();

/**
 * Sets props on an inner element (e.g. an <eui-button>), resetting the ones no longer given.
 * @param {HTMLElement} el
 * @param {Record<string, any>} props
 */
export function setProps(el, props) {
  const prev = given.get(el) ?? {};
  const any = /** @type {any} */ (el);
  for (const k of Object.keys(prev)) if (!(k in props)) any[k] = undefined;
  for (const [k, v] of Object.entries(props)) if (prev[k] !== v || any[k] !== v) any[k] = v;
  given.set(el, { ...props });
}

/**
 * Puts `kids` into `parent` in this order, and removes the nodes of `all` that are not in `kids`.
 * Other children of `parent` (slotted content) stay after them.
 * @param {Element} parent
 * @param {(Node | null | false | undefined)[]} kids
 * @param {(Node | null | undefined)[]} all
 */
export function place(parent, kids, all) {
  const want = /** @type {Node[]} */ (kids.filter(Boolean));
  for (const n of all) if (n && !want.includes(n) && n.parentNode === parent) parent.removeChild(n);
  want.forEach((n, i) => {
    if (parent.childNodes[i] !== n) parent.insertBefore(n, parent.childNodes[i] ?? null);
  });
}
