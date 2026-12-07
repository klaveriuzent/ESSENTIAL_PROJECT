/*
 * Small DOM helpers for the elements. Everything is built with createElement / setAttribute /
 * CSSOM (element.style.setProperty), never innerHTML or style attributes in markup, so the elements
 * are safe from markup injection and work under a strict Content Security Policy.
 */

import { URL_ATTRIBUTES, safeUrl } from '@klaveriuzent/essential-ui-core/url.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Creates an element. Props: className, attrs ({ name: value }, null/false removes), style
 * (object), on ({ event: handler }), text.
 * @param {string} tag
 * @param {{ className?: string, attrs?: Record<string, string | number | boolean | null | undefined>, style?: Record<string, string | number | null | undefined>, on?: Record<string, EventListener>, text?: string }} [props]
 * @param {(Node | string | null | undefined | false)[]} [children]
 * @returns {HTMLElement}
 */
export function h(tag, props = {}, children = []) {
  const el = document.createElement(tag);
  if (props.className) el.className = props.className;
  if (props.attrs) setAttrs(el, props.attrs);
  if (props.style) setStyle(el, props.style);
  if (props.on) for (const [name, fn] of Object.entries(props.on)) el.addEventListener(name, fn);
  if (props.text != null) el.textContent = props.text;
  append(el, children);
  return el;
}

/** Appends nodes and strings (as text) to `parent`, skipping empty values. */
export function append(parent, children) {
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
 * @param {Element} el
 * @param {Record<string, string | number | boolean | null | undefined>} attrs
 */
export function setAttrs(el, attrs) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) el.removeAttribute(name);
    else {
      const kind = URL_ATTRIBUTES[name.toLowerCase()];
      const text = value === true ? '' : String(value);
      el.setAttribute(name, kind ? safeUrl(text, kind) : text);
    }
  }
}

const kebab = (name) => (name.startsWith('--') ? name : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`));

/**
 * Replaces the inline style of `el` with `style` ({ paddingLeft: '4px', '--x': 'red' }) through CSSOM,
 * which a Content Security Policy without 'unsafe-inline' still allows.
 * @param {HTMLElement | SVGElement} el
 * @param {Record<string, string | number | null | undefined> | null | undefined} style
 */
export function setStyle(el, style) {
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
 * @param {HTMLElement} el
 * @param {{ 'data-slot': string, className?: string, style?: Record<string, any> }} part
 */
export function applyPart(el, part) {
  el.setAttribute('data-slot', part['data-slot']);
  if (part.className) el.setAttribute('class', part.className);
  else el.removeAttribute('class');
  setStyle(el, part.style);
}

/**
 * An SVG icon from core shapes ([tag, attributes] pairs on a 24x24 grid).
 * @param {[string, Record<string, string>][]} shapes
 * @param {{ size?: number | string, strokeWidth?: number | string, className?: string, label?: string }} [options]
 * @returns {SVGSVGElement}
 */
export function svgIcon(shapes, { size = 24, strokeWidth = 2, className, label } = {}) {
  const svg = /** @type {SVGSVGElement} */ (document.createElementNS(SVG_NS, 'svg'));
  const attrs = { xmlns: SVG_NS, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': strokeWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, String(v));
  if (className) svg.setAttribute('class', className);
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else svg.setAttribute('aria-hidden', 'true');
  for (const [tag, a] of shapes) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(a)) child.setAttribute(k, v);
    svg.append(child);
  }
  return svg;
}
