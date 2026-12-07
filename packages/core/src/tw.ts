/*
 * tw(base, ...overrides): joins class layers where a later layer wins over an earlier one for the same
 * CSS property, e.g. tw('px-4 py-2 rounded-md', 'p-0 rounded-none') -> 'p-0 rounded-none'.
 * Tailwind itself does not let the later class win ("p-2 p-0": the stylesheet order decides), so a
 * component merges its defaults with the user's classes (className, classNames.*, a ConfigProvider
 * preset) through this function.
 *
 * - Classes inside one layer never drop each other: a component's own "px-3 pl-8" stays as written.
 * - Variants count: "md:p-0" only replaces "md:p-*", "hover:bg-x" only "hover:bg-*".
 * - A wider class replaces the narrower ones under it: "p-0" drops "px-4" and "pt-2", "rounded-none"
 *   drops "rounded-t-md", "size-8" drops "w-*" and "h-*". A narrower class keeps the wider one
 *   ("px-0" keeps "p-4"), Tailwind already puts the narrower one last.
 * - Classes it does not know are always kept.
 */

import type { ClassValue } from './cx.ts';

const DISPLAY_SET = new Set(['block', 'inline-block', 'inline', 'flex', 'inline-flex', 'grid', 'inline-grid', 'hidden', 'contents', 'table', 'table-row', 'table-cell', 'flow-root', 'list-item']);
const POSITION_SET = new Set(['static', 'fixed', 'absolute', 'relative', 'sticky']);
const SIDES = ['t', 'r', 'b', 'l', 's', 'e', 'x', 'y'];

/** group -> the narrower groups a class of that group also replaces */
const COVERS: Record<string, string[]> = {
  p: ['px', 'py', 'pt', 'pr', 'pb', 'pl', 'ps', 'pe'],
  px: ['pl', 'pr', 'ps', 'pe'],
  py: ['pt', 'pb'],
  m: ['mx', 'my', 'mt', 'mr', 'mb', 'ml', 'ms', 'me'],
  mx: ['ml', 'mr', 'ms', 'me'],
  my: ['mt', 'mb'],
  size: ['w', 'h'],
  gap: ['gap-x', 'gap-y'],
  inset: ['inset-x', 'inset-y', 'top', 'right', 'bottom', 'left', 'start', 'end'],
  'inset-x': ['left', 'right', 'start', 'end'],
  'inset-y': ['top', 'bottom'],
  overflow: ['overflow-x', 'overflow-y'],
  rounded: ['rounded-t', 'rounded-r', 'rounded-b', 'rounded-l', 'rounded-s', 'rounded-e', 'rounded-tl', 'rounded-tr', 'rounded-br', 'rounded-bl', 'rounded-ss', 'rounded-se', 'rounded-es', 'rounded-ee'],
  'rounded-t': ['rounded-tl', 'rounded-tr'],
  'rounded-r': ['rounded-tr', 'rounded-br'],
  'rounded-b': ['rounded-br', 'rounded-bl'],
  'rounded-l': ['rounded-tl', 'rounded-bl'],
  'rounded-s': ['rounded-ss', 'rounded-es'],
  'rounded-e': ['rounded-se', 'rounded-ee'],
  'border-w': SIDES.map((s) => `border-w-${s}`),
  'border-w-x': ['border-w-l', 'border-w-r'],
  'border-w-y': ['border-w-t', 'border-w-b'],
  'border-color': SIDES.map((s) => `border-color-${s}`),
  'border-color-x': ['border-color-l', 'border-color-r'],
  'border-color-y': ['border-color-t', 'border-color-b'],
};

const SIMPLE =
  /^(min-w|min-h|max-w|max-h|w|h|size|gap-x|gap-y|gap|p[xytrblse]?|m[xytrblse]?|inset-x|inset-y|inset|top|right|bottom|left|start|end|z|opacity|order|leading|tracking|cursor|whitespace|grid-cols|grid-rows|col-span|row-span|basis|overflow-x|overflow-y|overflow|items|self|justify-items|justify-self|justify|line-clamp|aspect|object|select|pointer-events|duration|ease|place-items|place-content|space-x|space-y)-/;
const TEXT_SIZE = /^(xs|sm|base|lg|[2-9]?xl)(\/.+)?$/;
const TEXT_ALIGN = /^(left|center|right|justify|start|end)$/;
const TEXT_OTHER = /^(wrap|nowrap|balance|pretty|ellipsis|clip)$/;
const SHADOW_SIZE = /^(2xs|xs|sm|md|lg|xl|2xl|none|inner)$/;
const FONT_WEIGHT = /^(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/;
const BG_OTHER = /^(fixed|local|scroll|cover|contain|auto|center|top|bottom|left|right|repeat.*|no-repeat|none|clip-.*|origin-.*|linear-.*|gradient-.*|radial.*|conic.*|blend-.*)$/;
/** an arbitrary value that is a length, e.g. [13px], [length:var(--x)], [calc(...)] */
const LENGTH = /^\[(\d|\.\d|length:|calc|var\(--(text|spacing))/;

/**
 * Property group of one class without its variant ("p-4" -> "p"), or null when unknown.
 */
export function groupOf(c: string): string | null {
  if (DISPLAY_SET.has(c)) return 'display';
  if (POSITION_SET.has(c)) return 'position';
  if (c === 'visible' || c === 'invisible') return 'visibility';
  if (c === 'uppercase' || c === 'lowercase' || c === 'capitalize' || c === 'normal-case') return 'text-transform';
  if (c === 'italic' || c === 'not-italic') return 'font-style';
  if (c === 'underline' || c === 'overline' || c === 'line-through' || c === 'no-underline') return 'text-decoration';
  if (c === 'grow' || c.startsWith('grow-')) return 'grow';
  if (c === 'shrink' || c.startsWith('shrink-')) return 'shrink';
  let m = /^rounded(?:-(tl|tr|br|bl|ss|se|es|ee|t|r|b|l|s|e))?(?:-.+)?$/.exec(c);
  if (m) return m[1] ? `rounded-${m[1]}` : 'rounded';
  m = /^border(?:-([trblsexy]))?(?:-(.+))?$/.exec(c);
  if (m) {
    const [, side, v] = m;
    if (v === undefined || /^\d+$/.test(v) || LENGTH.test(v)) return side ? `border-w-${side}` : 'border-w';
    if (/^(solid|dashed|dotted|double|hidden|none)$/.test(v)) return 'border-style';
    if (/^(collapse|separate|spacing.*)$/.test(v)) return null;
    return side ? `border-color-${side}` : 'border-color';
  }
  if (c.startsWith('text-')) {
    const v = c.slice(5);
    if (TEXT_SIZE.test(v) || LENGTH.test(v)) return 'text-size';
    if (TEXT_ALIGN.test(v)) return 'text-align';
    if (TEXT_OTHER.test(v)) return null;
    return 'text-color';
  }
  if (c.startsWith('bg-')) return BG_OTHER.test(c.slice(3)) ? null : 'bg-color';
  if (c.startsWith('font-')) {
    const v = c.slice(5);
    if (FONT_WEIGHT.test(v)) return 'font-weight';
    return /^(sans|serif|mono)$/.test(v) || v.startsWith('[') ? 'font-family' : null;
  }
  if (c === 'shadow' || c.startsWith('shadow-')) {
    const v = c.slice(7);
    return !v || SHADOW_SIZE.test(v) || v.startsWith('[') ? 'shadow' : 'shadow-color';
  }
  if (c === 'ring' || c.startsWith('ring-')) {
    const v = c.slice(5);
    if (v.startsWith('offset')) return null;
    return !v || /^\d+$/.test(v) || v === 'inset' ? 'ring-w' : 'ring-color';
  }
  if (c.startsWith('flex-')) {
    const v = c.slice(5);
    if (/^(row|col)(-reverse)?$/.test(v)) return 'flex-dir';
    if (/^(wrap|nowrap|wrap-reverse)$/.test(v)) return 'flex-wrap';
    return 'flex';
  }
  m = SIMPLE.exec(c);
  return m ? m[1] : null;
}

/** "md:hover:!-mt-2" -> ["md:hover:", "mt-2"]; a ':' inside brackets is not a variant. */
function parse(cls: string): [variant: string, base: string] {
  let depth = 0;
  let cut = -1;
  for (let i = 0; i < cls.length; i++) {
    const ch = cls[i];
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
    else if (ch === ':' && depth === 0) cut = i;
  }
  const base = cls
    .slice(cut + 1)
    .replace(/^!|!$/g, '') // important, before (v3 style) or after (v4 style)
    .replace(/^-/, ''); // negative values
  return [cls.slice(0, cut + 1), base];
}

const cache = new Map<string, string>();

/**
 * Like cx, but a later layer wins over the earlier ones for the same property:
 * tw('px-4 py-2', 'p-0') -> 'p-0'.
 * @param layers Class strings, earliest first; falsy values are skipped.
 */
export function tw(...layers: ClassValue[]): string {
  const key = layers.map((l) => l || '').join('|');
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const taken = new Set<string>();
  const kept: string[] = [];
  for (let i = layers.length - 1; i >= 0; i--) {
    if (!layers[i]) continue;
    const own: string[] = [];
    const claims: string[] = [];
    for (const c of String(layers[i]).split(/\s+/)) {
      if (!c) continue;
      const [variant, base] = parse(c);
      const group = groupOf(base);
      if (group && taken.has(variant + group)) continue; // a later layer already sets it
      own.push(c);
      if (group) {
        claims.push(variant + group);
        for (const g of COVERS[group] ?? []) claims.push(variant + g);
      }
    }
    for (const k of claims) taken.add(k);
    kept.unshift(own.join(' '));
  }
  const out = [...new Set(kept.join(' ').split(' ').filter(Boolean))].join(' ');
  if (cache.size > 2000) cache.clear();
  cache.set(key, out);
  return out;
}
