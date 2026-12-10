/*
 * Anchor: the logic shared by the React component and <eui-anchor>, with no framework in it.
 * Links point at sections of the same page ("#id"); the one whose section is at the top of the
 * scroll area is active, and a click scrolls there smoothly (instantly when the system asks for
 * reduced motion).
 */

/** One link; children are shown indented under it (vertical direction only). */
export interface AnchorLinkItem<T = unknown> {
  key?: unknown;
  /** "#id" of a section on this page. Other links are left to the browser. */
  href: string;
  title?: T;
  children?: AnchorLinkItem<T>[];
}

/** Where the sections scroll: the page (window) or an element with its own scrollbar. */
export type AnchorContainer = HTMLElement | Window;

const MAX_LINKS = 1000;

/**
 * The id a link points at: "#part-1" -> "part-1". Null for anything that is not a same-page hash
 * ("/page", "https://...", "#", "#/route" of a hash router), so those stay plain links.
 */
export function anchorId(href: unknown): string | null {
  if (typeof href !== 'string' || !href.startsWith('#') || href.length < 2 || href[1] === '/' || href[1] === '!') return null;
  try {
    return decodeURIComponent(href.slice(1));
  } catch {
    return href.slice(1);
  }
}

/** The links in reading order with their depth (0 = top level); at most 1000. */
export function flatAnchors<T>(items: readonly AnchorLinkItem<T>[] | null | undefined, depth = 0, out: { item: AnchorLinkItem<T>; depth: number }[] = []): { item: AnchorLinkItem<T>; depth: number }[] {
  if (!Array.isArray(items)) return out;
  for (const item of items) {
    if (out.length >= MAX_LINKS) break;
    if (!item || typeof item.href !== 'string') continue;
    out.push({ item, depth });
    if (Array.isArray(item.children) && depth < 10) flatAnchors(item.children, depth + 1, out);
  }
  return out;
}

const isWindow = (c: AnchorContainer): c is Window => typeof window !== 'undefined' && c === window;

/** Top edge of the scroll area on screen. */
const areaTop = (c: AnchorContainer): number => (isWindow(c) ? 0 : c.getBoundingClientRect().top);

/** Whether the scroll area is scrolled to its end (within a pixel or two). */
function atEnd(c: AnchorContainer): boolean {
  if (isWindow(c)) {
    const el = c.document.documentElement;
    const max = Math.max(el.scrollHeight, c.document.body?.scrollHeight ?? 0) - c.innerHeight;
    return max > 0 && c.scrollY >= max - 2;
  }
  const max = c.scrollHeight - c.clientHeight;
  return max > 0 && c.scrollTop >= max - 2;
}

/** The section element of a link, or null. */
export function anchorTarget(href: string, doc: Document = document): HTMLElement | null {
  const id = anchorId(href);
  return id === null ? null : doc.getElementById(id);
}

/**
 * The link that is active now: the last section whose top has passed `offset + bounds` from the top
 * of the scroll area. At the very end of the scroll area the last section that shows wins, so a
 * short final section can still be reached. '' when no section has been reached.
 */
export function activeAnchor(hrefs: readonly string[], { container, offset = 0, bounds = 5, doc = document }: { container: AnchorContainer; offset?: number; bounds?: number; doc?: Document }): string {
  const top = areaTop(container);
  const limit = offset + bounds;
  let best = '';
  let bestTop = -Infinity;
  const seen: { href: string; top: number }[] = [];
  for (const href of hrefs) {
    const el = anchorTarget(href, doc);
    if (!el) continue;
    const at = el.getBoundingClientRect().top - top;
    seen.push({ href, top: at });
    if (at <= limit && at >= bestTop) {
      best = href;
      bestTop = at;
    }
  }
  if (seen.length && atEnd(container)) {
    const height = isWindow(container) ? container.innerHeight : container.clientHeight;
    const shown = seen.filter((s) => s.top < height);
    if (shown.length) return shown.reduce((a, b) => (b.top >= a.top ? b : a)).href;
  }
  return best;
}

/** Whether the user asked the system for less motion. */
export const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls the area so the target sits `offset` px below its top. */
export function scrollToAnchor(container: AnchorContainer, target: Element, offset = 0): void {
  const now = isWindow(container) ? container.scrollY : container.scrollTop;
  const y = Math.max(0, now + target.getBoundingClientRect().top - areaTop(container) - offset);
  const behavior: ScrollBehavior = reducedMotion() ? 'auto' : 'smooth';
  if (typeof container.scrollTo === 'function') container.scrollTo({ top: y, behavior });
  else if (!isWindow(container)) container.scrollTop = y;
}

/** Writes the link to the address bar without jumping: a new history entry, or the current one replaced. */
export function writeHash(href: string, replace = false): void {
  if (typeof history === 'undefined') return;
  try {
    if (replace) history.replaceState(history.state, '', href);
    else history.pushState(null, '', href);
  } catch {
    // sandboxed frames may refuse; the scroll still happened
  }
}
