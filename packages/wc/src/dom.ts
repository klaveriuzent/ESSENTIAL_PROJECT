/*
 * Small DOM helpers for the elements. Everything is built with createElement / setAttribute /
 * CSSOM (element.style.setProperty), never innerHTML or style attributes in markup, so the elements
 * are safe from markup injection and work under a strict Content Security Policy.
 */

import { URL_ATTRIBUTES, safeUrl } from '@klaveriuzent/essential-ui-core/url.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** An attribute value for setAttrs / h(): null, undefined and false remove the attribute, true sets it empty. */
export type AttrValue = string | number | boolean | null | undefined;
/** A style value for setStyle / h(): numbers get px (except unitless properties and custom properties). */
export type StyleValue = string | number | null | undefined;
/** A style object ({ paddingLeft: '4px', '--x': 'red' }). */
export type StyleMap = Record<string, StyleValue>;
/**
 * An event listener for any event name. Written as a method so its parameter is checked loosely:
 * a handler for a custom event ((e: CustomEvent) => ...) is accepted too.
 */
export type Listener = { handle(event: Event): void }['handle'];
/** Event listeners for h(): known DOM events get their own event type ((e) => e.key on keydown). */
export type Listeners = { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void } & Record<string, Listener>;
/** The props of h(). */
export interface HProps {
  className?: string;
  attrs?: Record<string, AttrValue>;
  style?: StyleMap;
  on?: Listeners;
  text?: string;
}
/** A child for h() / append(): a node, a string (as text), or an empty value that is skipped. */
export type Child = Node | string | null | undefined | false;
/** The props from a core `slots()` helper for one part. */
export interface PartProps {
  'data-slot': string;
  className?: string;
  style?: Record<string, StyleValue>;
}
/**
 * Icon shapes from the core package: [tag, attributes] pairs on a 24x24 grid
 * (e.g. Plus from '@klaveriuzent/essential-ui-core/icons.js').
 */
export type IconShapes = readonly (readonly (string | Record<string, string>)[])[];
/** Options of svgIcon() / icon(). */
export interface SvgIconOptions {
  size?: number | string;
  strokeWidth?: number | string;
  className?: string;
  label?: string;
}

/**
 * Creates an element. Props: className, attrs ({ name: value }, null/false removes), style
 * (object), on ({ event: handler }), text.
 * The tag name gives the element type: h('input') is an HTMLInputElement.
 */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: HProps, children?: Child[]): HTMLElementTagNameMap[K];
export function h(tag: string, props?: HProps, children?: Child[]): HTMLElement;
export function h(tag: string, props: HProps = {}, children: Child[] = []): HTMLElement {
  const el = document.createElement(tag);
  if (props.className) el.className = props.className;
  if (props.attrs) setAttrs(el, props.attrs);
  if (props.style) setStyle(el, props.style);
  if (props.on) for (const [name, fn] of Object.entries(props.on)) el.addEventListener(name, fn as EventListener);
  if (props.text != null) el.textContent = props.text;
  append(el, children);
  return el;
}

/** Appends nodes and strings (as text) to `parent`, skipping empty values. */
export function append(parent: Element | DocumentFragment, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    parent.append(typeof c === 'string' ? document.createTextNode(c) : c);
  }
}

/**
 * Sets or removes attributes: null, undefined and false remove, true sets an empty value.
 * URL attributes (href, src, action, formaction, ...) never take a script URL (javascript:, vbscript:)
 * or, for links, a data: URL: those become an inert 'about:blank#blocked', so a link that comes from
 * data (a vendor's website, a record's link) cannot run script in the app.
 */
export function setAttrs(el: Element, attrs: Record<string, AttrValue>): void {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) el.removeAttribute(name);
    else {
      const kind = URL_ATTRIBUTES[name.toLowerCase()];
      const text = value === true ? '' : String(value);
      el.setAttribute(name, kind ? safeUrl(text, kind) : text);
    }
  }
}

const kebab = (name: string) => (name.startsWith('--') ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

/**
 * Replaces the inline style of `el` with `style` ({ paddingLeft: '4px', '--x': 'red' }) through CSSOM,
 * which a Content Security Policy without 'unsafe-inline' still allows.
 */
export function setStyle(el: HTMLElement | SVGElement, style: StyleMap | null | undefined): void {
  el.style.cssText = '';
  if (!style) {
    el.removeAttribute('style');
    return;
  }
  for (const [name, value] of Object.entries(style)) {
    if (value === null || value === undefined || value === '') continue;
    el.style.setProperty(kebab(name), typeof value === 'number' && !name.startsWith('--') && !UNITLESS.has(name) ? `${value}px` : String(value));
  }
  if (!el.style.cssText) el.removeAttribute('style');
}

const UNITLESS = new Set(['opacity', 'zIndex', 'flex', 'flexGrow', 'flexShrink', 'fontWeight', 'lineHeight', 'order', 'zoom']);

/**
 * Applies the props from a core `slots()` helper ({ 'data-slot', className, style }) to an element.
 */
export function applyPart(el: HTMLElement | SVGElement, part: PartProps): void {
  el.setAttribute('data-slot', part['data-slot']);
  if (part.className) el.setAttribute('class', part.className);
  else el.removeAttribute('class');
  setStyle(el, part.style);
}

/**
 * An SVG icon from core shapes ([tag, attributes] pairs on a 24x24 grid).
 */
export function svgIcon(shapes: IconShapes, { size = 24, strokeWidth = 2, className, label }: SvgIconOptions = {}): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attrs = { xmlns: SVG_NS, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': strokeWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, String(v));
  if (className) svg.setAttribute('class', className);
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else svg.setAttribute('aria-hidden', 'true');
  // the core shapes are plain arrays; each one is a [tag, attributes] pair
  for (const [tag, a] of shapes as readonly (readonly [string, Record<string, string>])[]) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(a)) child.setAttribute(k, v);
    svg.append(child);
  }
  return svg;
}
