/*
 * Helpers for elements that draw an overlay in <body> (eui-modal, eui-drawer): ordering the parts
 * inside a container and passing props to inner elements such as the default footer buttons.
 */

/** Props last given to an inner element, so removed ones can be reset. */
const given = new WeakMap<HTMLElement, Record<string, unknown>>();

/**
 * Sets props on an inner element (e.g. an <eui-button>), resetting the ones no longer given.
 */
export function setProps(el: HTMLElement, props: Record<string, unknown>): void {
  const prev = given.get(el) ?? {};
  // any property name: the props of the inner element are not known here
  const target = el as unknown as Record<string, unknown>;
  for (const k of Object.keys(prev)) if (!(k in props)) target[k] = undefined;
  for (const [k, v] of Object.entries(props)) if (prev[k] !== v || target[k] !== v) target[k] = v;
  given.set(el, { ...props });
}

/**
 * Puts `kids` into `parent` in this order, and removes the nodes of `all` that are not in `kids`.
 * Other children of `parent` (slotted content) stay after them.
 */
export function place(parent: Element, kids: (Node | null | false | undefined)[], all: (Node | null | false | undefined)[]): void {
  const want = kids.filter(Boolean) as Node[];
  for (const n of all) if (n && !want.includes(n) && n.parentNode === parent) parent.removeChild(n);
  want.forEach((n, i) => {
    if (parent.childNodes[i] !== n) parent.insertBefore(n, parent.childNodes[i] ?? null);
  });
}
