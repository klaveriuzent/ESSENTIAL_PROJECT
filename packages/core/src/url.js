/*
 * URL safety for attributes set from data (href, src, action, ...). Browsers ignore leading control
 * characters and spaces, and tabs / newlines anywhere, when they read a URL's scheme, so
 * " java\tscript:alert(1)" is still a script URL; the check below reads the scheme the same way.
 */

/** The URL as the browser reads its scheme: leading control characters / spaces and every tab or newline removed. */
// eslint-disable-next-line no-control-regex -- matching the control characters browsers skip is the point
const normalize = (url) => String(url).replace(/^[\u0000- ]+/, '').replace(/[\t\n\r]/g, '');

const SCRIPT = /^(javascript|vbscript):/i;
const DATA = /^data:/i;

/** What a blocked URL becomes: an inert link target. */
export const BLOCKED_URL = 'about:blank#blocked';

/**
 * True when `url` would run script (javascript:, vbscript:) or, for navigation (`kind` 'link'),
 * load inline content (data:).
 * @param {unknown} url
 * @param {'link'|'resource'} [kind]  link: href, action, formaction; resource: src (images may be data: URLs)
 * @returns {boolean}
 */
export function isUnsafeUrl(url, kind = 'link') {
  if (url === null || url === undefined) return false;
  const u = normalize(url);
  return SCRIPT.test(u) || (kind === 'link' && DATA.test(u));
}

/**
 * The URL when it is safe, else BLOCKED_URL (null / undefined stay as they are).
 * @template {string | null | undefined} T
 * @param {T} url
 * @param {'link'|'resource'} [kind]
 * @returns {T | string}
 */
export function safeUrl(url, kind = 'link') {
  return isUnsafeUrl(url, kind) ? BLOCKED_URL : url;
}

/** Attributes that hold a URL, with the kind of check each needs. */
export const URL_ATTRIBUTES = /** @type {Readonly<Record<string, 'link'|'resource'>>} */ ({
  href: 'link',
  'xlink:href': 'link',
  action: 'link',
  formaction: 'link',
  src: 'resource',
  poster: 'resource',
});
