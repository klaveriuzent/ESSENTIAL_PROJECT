// Writes types/index.d.ts: TypeScript declarations for everything src/components/index.ts exports.
//   node scripts/gen-types.mjs
// Component props come from the API tables in src/docs/pages.js (the same tables the docs show), so
// types and docs stay in step; hooks, functions, icons and the locale packs are declared below by hand.
// Run it after adding a component (tests/types.test.js fails while an export has no declaration).
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { pages } from '../src/docs/pages.js';
import { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');

// ---------- exports of src/components/index.ts
const indexSrc = read('src/components/index.ts').replace(/\/\/.*$/gm, '');
const exportNames = [];
for (const m of indexSrc.matchAll(/export\s*\{([^}]*)\}/g)) {
  for (const part of m[1].split(',')) {
    const name = part.trim().split(/\s+as\s+/).pop().trim();
    if (name) exportNames.push(name);
  }
}

// ---------- API tables, with the docs section they sit in
const tables = [];
for (const page of pages) {
  for (const section of page.sections ?? []) {
    for (const api of section.api ?? []) tables.push({ section: section.id, ...api });
  }
}

const en = (t) => (t == null ? '' : typeof t === 'string' ? t : (t.en ?? t.id ?? ''));
const doc = (text, def) => {
  const lines = [];
  const t = en(text).replace(/\*\//g, '*\\/');
  if (t) lines.push(t);
  const d = en(def);
  if (d && d !== '-') lines.push(`@default ${d.replace(/\*\//g, '*\\/')}`);
  if (!lines.length) return '';
  return lines.length === 1 ? `  /** ${lines[0]} */\n` : `  /**\n${lines.map((l) => `   * ${l}`).join('\n')}\n   */\n`;
};

// ---------- turning the docs' type column into TypeScript
const KNOWN = new Set(['React', 'Record', 'Partial', 'Promise', 'Date', 'Array', 'HTMLElement', 'Element', 'Event', 'File', 'Blob', 'Node', 'Map', 'Set', 'Readonly', 'Omit', 'Pick']);
const referenced = new Set();

function fixParams(params) {
  if (!params.trim()) return '';
  if (/[{[]/.test(params)) return '...args: any[]';
  return params
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      if (p.includes(':')) return p;
      if (p.startsWith('...')) return `${p}: any[]`;
      const name = p.replace(/\?$/, '').replace(/[^\w$]/g, '_') || 'arg';
      return `${name}${p.endsWith('?') ? '?' : ''}: any`;
    })
    .join(', ');
}

function fixObject(body) {
  const entries = body
    .split(/[,;]/)
    .map((e) => e.trim())
    .filter((e) => e && e !== '...');
  return `{ ${entries
    .map((e) => {
      if (e.includes(':')) return e;
      const optional = e.endsWith('?');
      const key = e.replace(/\?$/, '');
      return /^[A-Za-z_$][\w$]*$/.test(key) ? `${key}${optional ? '?' : ''}: any` : null;
    })
    .filter(Boolean)
    .join('; ')} }`;
}

// type strings that do not parse (checked in a batch below) fall back to any
const invalid = new Set();
const seenTypes = new Map(); // ts text -> raw
function tsType(raw) {
  const t = tsTypeRaw(raw);
  seenTypes.set(t, raw);
  return invalid.has(t) ? 'any' : t;
}

function tsTypeRaw(raw) {
  if (typeof raw !== 'string') return 'any';
  let s = raw.trim();
  if (!s || s === '-' || s === '...') return 'any';
  // a method shown as its parameter list, e.g. "(name, value)": a function
  if (/^\([^()]*\)$/.test(s)) s = `${s} => any`;
  // descriptive types ("number (px)") lose their note
  s = s.replace(/\s*\((?:px|ms|%|e\.g\.[^)]*)\)/g, '');
  // arrow function parameters without types
  for (let i = 0; i < 4; i++) s = s.replace(/\(([^()]*)\)\s*=>/g, (_, p) => `(${fixParams(p)}) =>`);
  // object shapes without types; innermost first
  for (let i = 0; i < 4; i++) s = s.replace(/\{([^{}]*)\}/g, (all, body) => (/:\s*[^,;]/.test(body) && !/\b\w+\?,/.test(body) ? all.replace(/,/g, ';') : fixObject(body)));
  s = s
    .replace(/\bReactNode\b/g, 'React.ReactNode')
    .replace(/\bReactElement\b/g, 'React.ReactElement')
    .replace(/\bCSSProperties\b/g, 'React.CSSProperties')
    .replace(/(?<![\w.])object(?!\w)/g, 'Record<string, any>')
    .replace(/(?<![\w.])function(?!\w)/gi, '((...args: any[]) => any)')
    .replace(/React\.React\./g, 'React.')
    // a function type inside a union needs parentheses: "boolean | ((x: any) => boolean)"
    .replace(/\|\s*(\([^()]*\)\s*=>\s*[^|;]+?)(?=\s*(\||$|;))/g, '| ($1)');
  for (const m of s.matchAll(/(?<![.\w'"])([A-Z][A-Za-z0-9]*)(?![\w'"])/g)) if (!KNOWN.has(m[1])) referenced.add(m[1]);
  return s;
}

const propKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`);

function propsBody(rows) {
  let out = '';
  const seen = new Set();
  for (const [names, desc, type, def] of rows ?? []) {
    const list = String(names).split('/');
    // "open / onOpenChange" with "boolean / (open) => void": one type per name, in order
    const parts = typeof type === 'string' ? type.split(' / ') : [];
    const perName = list.length > 1 && parts.length === list.length;
    const shared = tsType(typeof type === 'string' && !perName ? type.replace(/ \/ /g, ' | ') : type);
    list.forEach((raw, i) => {
      const n = raw.replace(/\(.*?\)/g, '').trim();
      if (!/^[A-Za-z_$][\w$-]*$/.test(n) || seen.has(n)) return;
      seen.add(n);
      out += `${doc(desc, def)}  ${propKey(n)}?: ${perName ? tsType(parts[i]) : shared};\n`;
    });
  }
  return out;
}

// ---------- table name -> declaration name
const pascal = (s) => s.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : '')).replace(/^./, (c) => c.toUpperCase());
const components = new Set(exportNames.filter((n) => /^[A-Z]/.test(n) && !n.endsWith('Icon') && n !== 'AVATAR_GRADIENTS'));
const SPECIAL = {
  'Radio / Radio.Button': 'RadioProps',
  'Tiny.Line / Tiny.Area / Tiny.Column': 'TinyChartProps',
  'Skeleton.Avatar / Button / Input / Image / Node': 'SkeletonElementProps',
  'FormInstance (Form.useForm)': 'FormInstance',
  'MessageConfig (message.open)': 'MessageConfig',
  'notification.open / success / info / warning / error (config)': 'NotificationConfig',
  'menu.items[]': 'DropdownMenuItem',
  'Modal.confirm / info / success / warning / error': 'ModalFuncConfig',
  'userMenu.items[]': 'HeaderUserMenuItem',
};
const IN_TABLE_SECTION = { Column: 'TableColumn', Pagination: 'TablePaginationConfig', Locale: 'TableLocale' };

// first pass: collect every type string and check which ones parse
for (const t of tables) propsBody(t.props);
{
  const list = [...seenTypes.keys()];
  const tmp = new URL('types/.probe.ts', root);
  mkdirSync(new URL('types/', root), { recursive: true });
  // the parser stops at the first error: drop that line and parse again until it is clean
  for (let round = 0; round < 200; round++) {
    const probe = list.map((t, i) => `type T${i} = ${invalid.has(t) ? 'any' : t};`).join('\n');
    writeFileSync(tmp, `import * as React from 'react';\n${probe}\n`);
    const res = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['oxlint', fileURLToPath(tmp)], { encoding: 'utf8', shell: process.platform === 'win32' });
    const m = `${res.stdout}${res.stderr}`.match(/\.probe\.ts:(\d+):\d+/);
    const bad = m && list[Number(m[1]) - 2]; // header line, 1-based lines
    if (!bad || invalid.has(bad)) break;
    invalid.add(bad);
  }
  rmSync(tmp, { force: true });
  if (invalid.size) console.log(`${invalid.size} doc types did not parse and are typed as any`);
  if (process.env.DEBUG_TYPES) for (const t of invalid) console.log(`  ${t}`);
}
referenced.clear();

const interfaces = []; // [name, body, doc]
const componentProps = {}; // component -> props interface name
const statics = {}; // component -> { member: type }

for (const t of tables) {
  const name = t.name;
  if (/\(\)|^message\.|^notification\.destroy|^createIcon|^initialsOf|^applyFilters|^validateFlow|\.\.\./.test(name) && !SPECIAL[name]) continue;
  let iface = SPECIAL[name];
  if (!iface && t.section === 'table' && IN_TABLE_SECTION[name]) iface = IN_TABLE_SECTION[name];
  if (!iface) {
    const base = name.split('.')[0];
    if (components.has(base)) iface = `${pascal(name)}Props`;
    else iface = pascal(name);
  }
  if (interfaces.some(([n]) => n === iface)) continue;
  interfaces.push([iface, propsBody(t.props), `${name} (docs: ${t.section})`]);

  if (iface.endsWith('Props')) {
    if (name.includes('.') && !SPECIAL[name]) {
      const [base, member] = name.split('.');
      if (/^[A-Za-z_$][\w$]*$/.test(member)) (statics[base] ??= {})[member] = `React.FC<${iface} & BaseProps>`;
    } else if (!name.includes('.') && components.has(name)) componentProps[name] = iface;
  }
}
// shared tables that cover several members
(statics.Radio ??= {}).Button = 'React.FC<RadioProps & BaseProps>';
componentProps.Radio ??= 'RadioProps';
statics.Tiny = { Line: 'React.FC<TinyChartProps & BaseProps>', Area: 'React.FC<TinyChartProps & BaseProps>', Column: 'React.FC<TinyChartProps & BaseProps>' };
statics.Skeleton = { ...statics.Skeleton, Avatar: 'React.FC<SkeletonElementProps & BaseProps>', Button: 'React.FC<SkeletonElementProps & BaseProps>', Input: 'React.FC<SkeletonElementProps & BaseProps>', Image: 'React.FC<SkeletonElementProps & BaseProps>', Node: 'React.FC<SkeletonElementProps & BaseProps>' };
(statics.Input ??= {}).OTP = 'React.FC<InputOTPProps & BaseProps>';
(statics.Form ??= {}).useForm = '(form?: FormInstance) => [FormInstance]';
(statics.Grid ??= {}).useBreakpoint = '() => Record<string, boolean>';
statics.Modal = {
  ...statics.Modal,
  confirm: '(config: ModalFuncProps) => ModalRef',
  info: '(config: ModalFuncProps) => ModalRef',
  success: '(config: ModalFuncProps) => ModalRef',
  warning: '(config: ModalFuncProps) => ModalRef',
  error: '(config: ModalFuncProps) => ModalRef',
};
(statics.ConfigProvider ??= {}).useConfig = '() => ConfigValue';

// ---------- the locale type, from the English pack
function shape(v, depth = 2) {
  if (typeof v === 'function') return '(...args: any[]) => any';
  if (Array.isArray(v)) return 'string[]';
  if (v && typeof v === 'object') {
    const pad = ' '.repeat(depth * 2);
    return `{\n${Object.entries(v)
      .map(([k, x]) => `${pad}${propKey(k)}?: ${shape(x, depth + 1)};`)
      .join('\n')}\n${' '.repeat((depth - 1) * 2)}}`;
  }
  return 'string';
}
const { global: _g, ...enPacks } = enUS;
const localeType = `export interface LocaleGlobal {
  /** Language code put on the provider's wrapper and used for dates, e.g. 'id' */
  lang?: string;
  /** Locale for Intl number formatting, e.g. 'id-ID' */
  numberLocale?: string;
  /** Currency code, e.g. 'IDR' */
  currency?: string;
  /** Money prefix of CurrencyInput / LineItems, e.g. 'Rp' */
  currencySymbol?: string;
  /** Thousands separator of numbers and money, e.g. '.' */
  groupSeparator?: string;
  /** Decimal separator, e.g. ',' */
  decimalSeparator?: string;
}

/** Texts per component (every key optional) plus the shared number format. */
export interface Locale {
  global?: LocaleGlobal;
${Object.entries(enPacks)
  .map(([name, v]) => `  ${name}?: ${shape(v, 2)};`)
  .join('\n')}
  [component: string]: any;
}`;

// ---------- hand-written declarations
const MANUAL = {
  useAdminLayout: 'export declare function useAdminLayout(): { collapsed: boolean; setCollapsed: (collapsed: boolean) => void; toggle: () => void; isMobile: boolean; [key: string]: any };',
  containsKey: 'export declare function containsKey(items: MenuItem[], key: string): boolean;',
  findItem: 'export declare function findItem(items: MenuItem[], key: string): MenuItem | undefined;',
  findParentKeys: 'export declare function findParentKeys(items: MenuItem[], key: string): string[];',
  AVATAR_GRADIENTS: 'export declare const AVATAR_GRADIENTS: string[];',
  initialsOf: 'export declare function initialsOf(name: string): string;',
  validateFlow: 'export declare function validateFlow(flow: { nodes: any[]; edges: any[]; [key: string]: any }): { id?: string; type: string; message?: string; [key: string]: any }[];',
  applyFilters: 'export declare function applyFilters<T = any>(rows: T[], filters: any[], fields?: any[], search?: string): T[];',
  themeVars: 'export declare function themeVars(theme?: ThemeConfig): Record<string, string>;',
  useConfig: 'export declare function useConfig(): ConfigValue;',
  useComponentLocale: 'export declare function useComponentLocale<T extends Record<string, any>>(name: string, defaults: T, own?: Partial<T>): T;',
  useFormatLocale: 'export declare function useFormatLocale(): LocaleGlobal;',
  useIcons: 'export declare function useIcons<T extends Record<string, React.ComponentType<any>>>(defaults: T): T;',
  createIcon: 'export declare function createIcon(name: string, shapes: [string, Record<string, string | number>][]): IconComponent;',
  message: `export declare const message: {
  open(config: MessageConfig): () => void;
  success(content: React.ReactNode | MessageConfig, duration?: number): () => void;
  info(content: React.ReactNode | MessageConfig, duration?: number): () => void;
  warning(content: React.ReactNode | MessageConfig, duration?: number): () => void;
  error(content: React.ReactNode | MessageConfig, duration?: number): () => void;
  loading(content: React.ReactNode | MessageConfig, duration?: number): () => void;
  destroy(key?: string | number): void;
  config(options: Record<string, any>): void;
};`,
  notification: `export declare const notification: {
  open(config: NotificationConfig): void;
  success(config: NotificationConfig): void;
  info(config: NotificationConfig): void;
  warning(config: NotificationConfig): void;
  error(config: NotificationConfig): void;
  destroy(key?: string | number): void;
  /** placement, top, bottom, duration, and locale: { close } */
  config(options: Record<string, any>): void;
};`,
};

const header = `/*
 * TypeScript declarations for ESSENTIAL UI.
 * Generated by scripts/gen-types.mjs from src/components/index.ts and the API tables of the docs
 * (src/docs/pages.js); do not edit by hand. Unknown or free-form shapes are typed loosely (any).
 */
import * as React from 'react';

/** Props every component also takes. */
export interface BaseProps {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  id?: string;
  'aria-label'?: string;
  [data: \`data-\${string}\`]: unknown;
}

/** An icon: size (24), color, strokeWidth (2), className and any SVG attribute. */
export type IconComponent = React.FC<React.SVGProps<SVGSVGElement> & { size?: number | string; color?: string; strokeWidth?: number | string; title?: string }>;

export interface ThemeConfig {
  primary?: string;
  secondary?: string;
  success?: string;
  info?: string;
  warning?: string;
  danger?: string;
  primaryLight?: string;
  secondaryLight?: string;
  successLight?: string;
  infoLight?: string;
  dangerLight?: string;
  primaryStrong?: string;
  secondaryStrong?: string;
  successStrong?: string;
  dangerStrong?: string;
  page?: string;
  pageDark?: string;
  surface?: string;
  surfaceDark?: string;
  sidebar?: string;
  sidebarDark?: string;
  line?: string;
  lineDark?: string;
  ink?: string;
  inkDark?: string;
  fontFamily?: string;
  /** Medium corner radius (default 0.375rem); the small, large and extra-large radii scale with it. A number is pixels */
  borderRadius?: number | string;
  radiusSm?: number | string;
  radiusMd?: number | string;
  radiusLg?: number | string;
  radiusXl?: number | string;
  /** Spacing step (default 0.25rem): heights, paddings and gaps are multiples of it. Smaller = denser. A number is pixels */
  spacing?: number | string;
  /** Height of a badge count (default 18px), tuned with badgeFontSize for the default font. A number is pixels */
  badgeSize?: number | string;
  /** Font size of a badge count (default 11.5px); adjust with badgeSize when you use another font */
  badgeFontSize?: number | string;
}

export interface ConfigProviderProps {
  /** Texts and number format, e.g. idID or enUS; partial objects merge per component */
  locale?: Locale;
  /** Default size of fields (Form and the field's own size win) */
  componentSize?: 'small' | 'middle' | 'large';
  /** Disable every field inside */
  componentDisabled?: boolean;
  /** Default look of fields */
  variant?: 'outlined' | 'filled' | 'underlined' | 'borderless';
  /** Theme colors as CSS values; popups opened from inside follow them too */
  theme?: ThemeConfig;
  /** Default props per component name; the props where a component is used still win */
  components?: ComponentsConfig;
  children?: React.ReactNode;
}

export interface ConfigValue {
  locale?: Locale;
  componentSize?: 'small' | 'middle' | 'large';
  componentDisabled?: boolean;
  variant?: 'outlined' | 'filled' | 'underlined' | 'borderless';
  theme?: ThemeConfig;
  components?: ComponentsConfig;
}

export interface ModalFuncProps extends ModalFuncConfig {
  title?: React.ReactNode;
  content?: React.ReactNode;
  icon?: React.ReactNode;
  okText?: React.ReactNode;
  cancelText?: React.ReactNode;
  onOk?: () => any;
  onCancel?: () => any;
  width?: number | string;
}
export interface ModalRef {
  destroy(): void;
  update(config: ModalFuncProps): void;
}

${localeType}

export declare const idID: Locale;
export declare const enUS: Locale;
`;

// ---------- write
let out = header;
for (const [name, body, from] of interfaces) out += `\n/** ${from} */\nexport interface ${name} {\n${body}  [key: string]: any;\n}\n`;

// ConfigProvider `components`: default props per exported component that has a props interface
const presetNames = exportNames.filter((n) => n !== 'ConfigProvider' && interfaces.some(([i]) => i === `${n}Props`));
out += `\n/** ConfigProvider components: default props per component; className / style / classNames / styles merge with the props where the component is used */\nexport interface ComponentsConfig {\n${presetNames.map((n) => `  ${n}?: Partial<${n}Props>;\n`).join('')}  [component: string]: Record<string, any> | undefined;\n}\n`;

const declared = new Set(interfaces.map(([n]) => n).concat(['BaseProps', 'IconComponent', 'ThemeConfig', 'ComponentsConfig','ConfigProviderProps', 'ConfigValue', 'ModalFuncProps', 'ModalRef', 'Locale', 'LocaleGlobal']));
const missingTypes = [...referenced].filter((r) => !declared.has(r) && !components.has(r)).sort();
if (missingTypes.length) out += `\n// names the docs mention without a table of their own\n${missingTypes.map((n) => `export type ${n} = any;`).join('\n')}\n`;
if (!declared.has('MenuItem')) out += 'export type MenuItem = any;\n';

out += '\n// ---------- components\n';
for (const name of exportNames) {
  // already declared by hand above (e.g. the locale packs)
  if (out.includes(`export declare const ${name}:`) || out.includes(`export declare function ${name}(`)) continue;
  if (MANUAL[name]) {
    out += `${MANUAL[name]}\n`;
    continue;
  }
  if (name.endsWith('Icon')) {
    out += `export declare const ${name}: IconComponent;\n`;
    continue;
  }
  if (!/^[A-Z]/.test(name)) {
    out += `export declare const ${name}: any;\n`;
    continue;
  }
  const props = name === 'ConfigProvider' ? 'ConfigProviderProps' : (componentProps[name] ?? 'Record<string, any>');
  const members = statics[name] ? ` & {\n${Object.entries(statics[name]).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}` : '';
  out += `export declare const ${name}: React.FC<${props} & BaseProps>${members};\n`;
}

mkdirSync(new URL('types/', root), { recursive: true });
writeFileSync(new URL('types/index.d.ts', root), out);
console.log(`types/index.d.ts: ${exportNames.length} exports, ${interfaces.length} interfaces`);
