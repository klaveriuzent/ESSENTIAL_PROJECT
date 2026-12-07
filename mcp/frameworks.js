/*
 * Framework-aware answers of the MCP server: which package to use for which stack, how to set it up, and
 * a component's usage in Web Components / Vue / Blazor / Angular / Svelte / plain HTML. The package data
 * and snippets come from src/docs/frameworks.js (the same data as the docs site); the element, Vue and
 * Blazor API summaries are read from the package sources themselves (the header comment of each element
 * file in packages/wc/src, the Vue components' metadata `component.__eui` from packages/vue/src plus the
 * generated packages/vue/lib/index.d.ts when present, the [Parameter] properties and their XML docs in
 * packages/blazor/src), so they never drift from the code. Every function returns Markdown text.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  BLAZOR_COMPONENTS,
  CONVENTIONS,
  FRAMEWORKS,
  FRAMEWORK_TARGETS,
  GUIDES,
  GUIDE_ORDER,
  NEAREST,
  NPMRC_NOTE,
  PACKAGES,
  ROADMAP,
  SECURITY,
  SNIPPETS,
  STACKS,
  STATUS,
  VUE_COMPONENTS,
  WC_ELEMENTS,
  tr,
} from '../src/docs/frameworks.js';
import { components, findComponent, getComponent, getGuide, listComponents } from './docs.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WC_SRC = `${ROOT}packages/wc/src/`;
const BLAZOR_SRC = `${ROOT}packages/blazor/src/`;
const VUE_TYPES = `${ROOT}packages/vue/lib/index.d.ts`;

/**
 * The Vue components (name -> component with its `__eui` metadata: tag, defs, models, events). Loaded
 * once at start; when Vue is not installed, the Vue answers fall back to the snippets alone.
 */
let vueComponents = {};
try {
  ({ components: vueComponents } = await import('../packages/vue/src/index.ts'));
} catch {
  vueComponents = {};
}

export { FRAMEWORKS };
export const GUIDE_IDS = GUIDE_ORDER;

/** Display names of the `framework` values. */
export const FRAMEWORK_NAMES = { react: 'React', 'web-components': 'Web Components', html: 'HTML', angular: 'Angular', vue: 'Vue', svelte: 'Svelte', blazor: 'Blazor' };
/** What a component is called in each package target. */
const PORT_NAMES = { wc: 'Web Components', vue: 'Vue', blazor: 'Blazor' };
const PORTS = { wc: WC_ELEMENTS, vue: VUE_COMPONENTS, blazor: BLAZOR_COMPONENTS };
/** The setup guide of each `framework` value. */
const GUIDE_OF = { react: 'react', 'web-components': 'web-components', html: 'html', angular: 'angular', vue: 'vue', svelte: 'svelte', blazor: 'blazor' };

const pkg = (id) => PACKAGES.find((p) => p.id === id);
const pkgLine = (id, lang) => {
  const p = pkg(id);
  const label = lang === 'id' ? 'Paket' : 'Package';
  return `${label}: \`${p.name}\` ${p.version} · ${tr(STATUS[p.status], lang)} · ${p.registry}`;
};

/** Checks a `framework` value; returns an error result for an unknown one. */
function checkFramework(framework, lang) {
  if (framework === undefined || FRAMEWORKS.includes(framework)) return undefined;
  const text =
    lang === 'id'
      ? `Framework tidak dikenal: "${framework}". Pilihan: ${FRAMEWORKS.join(', ')}.`
      : `Unknown framework: "${framework}". Choices: ${FRAMEWORKS.join(', ')}.`;
  return { error: true, text };
}

// ---------------------------------------------------------------------------------------------------------
// API summaries read from the package sources

/** The header comment of an element file, without the comment markers. */
function elementDoc(file) {
  const path = `${WC_SRC}${file}`;
  if (!existsSync(path)) return '';
  const m = readFileSync(path, 'utf8').match(/\/\*([\s\S]*?)\*\//);
  return m ? m[1].split('\n').map((l) => l.replace(/^\s*\* ?/, '')).join('\n').trim() : '';
}

/** Plain text of a C# XML doc comment. */
const xmlText = (s) =>
  s
    .replace(/<see\s+cref="([^"]+)"\s*\/>/g, (_, ref) => `\`${ref.split('.').pop()}\``)
    .replace(/<c>([\s\S]*?)<\/c>/g, '`$1`')
    .replace(/<code>[\s\S]*?<\/code>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

let blazorClassesCache;
/** name -> { base, params: [{ name, type, doc }] } for every class in packages/blazor/src. */
function blazorClasses() {
  if (blazorClassesCache) return blazorClassesCache;
  const out = new Map();
  const files = [
    ...readdirSync(BLAZOR_SRC).filter((f) => f.endsWith('.cs')),
    ...readdirSync(`${BLAZOR_SRC}Components/`).filter((f) => f.endsWith('.cs')).map((f) => `Components/${f}`),
  ];
  for (const file of files) {
    let current;
    let doc = [];
    for (const line of readFileSync(`${BLAZOR_SRC}${file}`, 'utf8').split(/\r?\n/)) {
      const t = line.trim();
      const cls = t.match(/^public\s+(?:sealed\s+|abstract\s+)?class\s+(\w+)(?:<\w+>)?\s*(?::\s*(\w+))?/);
      if (cls) {
        current = { base: cls[2], params: [] };
        out.set(cls[1], current);
        doc = [];
        continue;
      }
      if (t.startsWith('///')) {
        doc.push(t.slice(3));
        continue;
      }
      const param = t.match(/^\[Parameter(?:,\s*EditorRequired)?\]\s*public\s+(.+?)\s+(\w+)\s*\{/);
      if (param && current) {
        current.params.push({ name: param[2], type: param[1], doc: xmlText(doc.join(' ')), required: t.includes('EditorRequired') });
        doc = [];
      } else if (t && !t.startsWith('[')) doc = [];
    }
  }
  blazorClassesCache = out;
  return out;
}

/** The [Parameter]s of a Blazor component, its own first, then those of its base classes. */
function blazorParams(name) {
  const classes = blazorClasses();
  const own = [];
  const inherited = [];
  for (let c = classes.get(name), first = true; c; c = classes.get(c.base), first = false) (first ? own : inherited).push(...c.params);
  return { own, inherited };
}

const paramTable = (params, lang) => {
  const head = lang === 'id' ? '| Parameter | Tipe | Keterangan |' : '| Parameter | Type | Description |';
  const cell = (v) => String(v).replace(/\|/g, '\\|');
  return [head, '|---|---|---|', ...params.map((p) => `| ${p.name}${p.required ? ' (required)' : ''} | \`${cell(p.type)}\` | ${cell(p.doc || '-')} |`)].join('\n');
};

let vueTypesCache;
/** name -> { prop: TypeScript type } from the generated packages/vue/lib/index.d.ts (empty when not built). */
function vueTypes() {
  if (vueTypesCache) return vueTypesCache;
  vueTypesCache = new Map();
  if (!existsSync(VUE_TYPES)) return vueTypesCache;
  const text = readFileSync(VUE_TYPES, 'utf8');
  for (const m of text.matchAll(/export interface (Eui\w+)Props \{\r?\n([\s\S]*?)\r?\n\}/g)) {
    const props = {};
    for (const line of m[2].split(/\r?\n/)) {
      const p = line.match(/^\s{2}(\w+)\?: (.+);$/);
      if (p) props[p[1]] = p[2];
    }
    vueTypesCache.set(m[1], props);
  }
  return vueTypesCache;
}

const DEF_TYPES = { string: 'string', boolean: 'boolean', number: 'number', json: 'object / array / function' };
const kebab = (s) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Props, v-model and events of one Vue component, from its metadata (and the generated types). */
function vueApi(name, lang) {
  const meta = vueComponents[name]?.__eui;
  if (!meta) return [];
  const types = vueTypes().get(name) ?? {};
  const modelProps = new Set(meta.models.map((m) => m.prop));
  const cell = (v) => String(v).replace(/\|/g, '\\|');
  const out = [`### ${name} (<${meta.tag}>)`, ''];
  out.push(lang === 'id' ? '| Prop | Tipe | Ditulis sebagai |' : '| Prop | Type | Written as |', '|---|---|---|');
  for (const [prop, def] of Object.entries(meta.defs)) {
    if (modelProps.has(prop)) continue;
    const attr = def.attribute === false ? null : def.attribute || kebab(prop);
    let how;
    if (def.type === 'json' || !attr) how = `${lang === 'id' ? 'properti' : 'property'} (\`:${kebab(prop)}="..."\`)`;
    else how = `${lang === 'id' ? 'atribut' : 'attribute'} \`${attr}\``;
    out.push(`| ${prop} | \`${cell(types[prop] ?? DEF_TYPES[def.type] ?? def.type)}\` | ${how} |`);
  }
  out.push('');
  if (meta.models.length) {
    out.push('v-model:', '');
    for (const m of meta.models) {
      const bind = m.prop === 'modelValue' ? 'v-model' : `v-model:${m.prop}`;
      const when = m.lazyEvent ? `\`${m.event}\` (\`.lazy\`: \`${m.lazyEvent}\`)` : `\`${m.event}\``;
      const controlled = m.controlled ? (lang === 'id' ? '; terkendali: hanya state yang mengubahnya' : '; controlled: only the bound state changes it') : '';
      out.push(`- \`${bind}\` (${m.tsType ?? 'any'}) ${lang === 'id' ? 'diperbarui pada event' : 'updated on'} ${when}${controlled}`);
    }
    out.push('');
  }
  if (meta.events.length) {
    const head = lang === 'id' ? 'Event (handler menerima `(detail, event)`): ' : 'Events (the handler gets `(detail, event)`): ';
    out.push(head + meta.events.map((e) => `\`@${e}\``).join(', '), '');
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------
// get_component(name, framework)

const supported = (target) => components.filter((c) => PORTS[target].some((x) => x.component === c.id)).map((c) => c.id);

function notAvailable(c, framework, lang) {
  const target = FRAMEWORK_TARGETS[framework];
  const name = FRAMEWORK_NAMES[framework];
  const title = tr(c.title, 'en');
  const near = NEAREST[c.id];
  const list = supported(target).map((id) => `\`${id}\``).join(', ');
  const out = [
    lang === 'id' ? `# ${title}: belum tersedia di ${name}` : `# ${title}: not available yet in ${name}`,
    '',
    lang === 'id'
      ? `${title} belum punya versi ${PORT_NAMES[target]}. Jangan memakai komponen React di aplikasi ${name}.`
      : `${title} has no ${PORT_NAMES[target]} version yet. Do not use the React component in a ${name} app.`,
  ];
  if (near) {
    out.push(
      '',
      lang === 'id'
        ? `Pilihan terdekat: ${tr(near.how, lang)}. Lihat \`get_component("${near.to}", framework: "${framework}")\`.`
        : `Nearest option: ${tr(near.how, lang)}. See \`get_component("${near.to}", framework: "${framework}")\`.`
    );
  }
  out.push('', lang === 'id' ? `Tersedia di ${name}: ${list}.` : `Available in ${name}: ${list}.`);
  return { error: false, text: out.join('\n') };
}

/** A component's usage in one framework, or today's React answer when the framework is react / omitted. */
export function getComponentFor(query, lang = 'id', withCode = true, framework) {
  const bad = checkFramework(framework, lang);
  if (bad) return bad;
  if (!framework || framework === 'react') return getComponent(query, lang, withCode);
  const c = findComponent(query);
  if (!c) return getComponent(query, lang, withCode); // the usual "not found" answer
  const target = FRAMEWORK_TARGETS[framework];
  const name = FRAMEWORK_NAMES[framework];
  const snip = SNIPPETS[c.id];
  const title = tr(c.title, 'en');
  const guide = GUIDES[GUIDE_OF[framework]];

  if (target === 'blazor') {
    const comps = BLAZOR_COMPONENTS.filter((b) => b.component === c.id);
    if (!comps.length) return notAvailable(c, framework, lang);
    const out = [`# ${title}: Blazor (${comps.map((b) => b.name).join(', ')})`, '', tr(c.description, lang), '', pkgLine('blazor', lang)];
    out.push(lang === 'id' ? 'Setup: `get_framework_guide("blazor")`.' : 'Setup: `get_framework_guide("blazor")`.', '');
    out.push(lang === 'id' ? '## Aturan' : '## Rules', '', ...guide.cheat.map((l) => `- ${l}`), '');
    out.push(lang === 'id' ? '## Contoh' : '## Example', '', '```razor', snip.blazor, '```', '');
    out.push(lang === 'id' ? '## Parameter' : '## Parameters', '');
    const base = blazorParams('EuiComponentBase').own;
    for (const b of comps) {
      const { own, inherited } = blazorParams(b.name);
      out.push(`### ${b.name}${b.generic ? `<${b.generic}>` : ''}`, '');
      if (own.length) out.push(paramTable(own, lang), '');
      // shared field / picker parameters (EuiFieldBase, EuiPickerBase, ...); EuiComponentBase comes once below
      const extra = inherited.filter((p) => !base.some((q) => q.name === p.name));
      if (extra.length) out.push(lang === 'id' ? 'Juga (dari kelas dasarnya):' : 'Also (from its base class):', '', paramTable(extra, lang), '');
    }
    out.push(
      lang === 'id' ? '### Semua komponen' : '### Every component',
      '',
      paramTable(base, lang),
      '',
      lang === 'id' ? 'Atribut lain (`id`, `aria-*`, `data-*`) diteruskan ke elemennya.' : 'Any other attribute (`id`, `aria-*`, `data-*`) passes through to the element.'
    );
    return { text: out.join('\n').trimEnd() };
  }

  if (target === 'vue') {
    const comps = VUE_COMPONENTS.filter((v) => v.component === c.id);
    if (!comps.length) return notAvailable(c, framework, lang);
    const out = [`# ${title}: Vue (${comps.map((v) => v.name).join(', ')})`, '', tr(c.description, lang), '', pkgLine('vue', lang)];
    if (pkg('vue').status === 'next') { // only while the package is not released
      out.push(
        lang === 'id'
          ? 'Paket Vue sudah ada di repo tetapi belum dirilis (ikut rilis berikutnya). Sampai rilis, pakai elemen <eui-*> langsung: `get_component(id, framework: "web-components")` dan langkah terakhir `get_framework_guide("vue")`.'
          : 'The Vue package is in the repository but not released yet (ships in the next release). Until then, use the <eui-*> elements directly: `get_component(id, framework: "web-components")` and the last step of `get_framework_guide("vue")`.'
      );
    }
    out.push('Setup: `get_framework_guide("vue")`.', '');
    out.push(lang === 'id' ? '## Aturan Vue' : '## Vue rules', '', ...guide.cheat.map((l) => `- ${l}`), '');
    out.push(lang === 'id' ? '## Contoh' : '## Example', '', '```vue', snip.vue, '```', '');
    out.push(lang === 'id' ? '## Props, v-model, dan event' : '## Props, v-model and events', '');
    for (const v of comps) out.push(...vueApi(v.name, lang));
    out.push(
      lang === 'id'
        ? 'Slot: slot default = isi utama; slot bernama (`<template #title>`, `#extra`, `#footer`, key tab) menjadi bagian elemen dengan nama yang sama. `class`, `style`, `id`, `aria-*` diteruskan ke elemennya.'
        : 'Slots: the default slot is the main content; named slots (`<template #title>`, `#extra`, `#footer`, tab keys) become the element parts of the same name. `class`, `style`, `id`, `aria-*` pass through to the element.',
      ''
    );
    if (withCode) {
      out.push(lang === 'id' ? '## Arti tiap prop, event, dan slot (API elemen yang dirender)' : '## Meaning of each prop, event and slot (API of the rendered element)', '');
      const tags = WC_ELEMENTS.filter((e) => comps.some((v) => v.tag === e.tag));
      for (const file of [...new Set(tags.map((e) => e.file))]) out.push(`### ${tags.filter((e) => e.file === file).map((e) => `<${e.tag}>`).join(', ')} (packages/wc/src/${file})`, '', '```text', elementDoc(file), '```', '');
    }
    return { text: out.join('\n').trimEnd() };
  }

  const tags = WC_ELEMENTS.filter((e) => e.component === c.id);
  if (!tags.length) return notAvailable(c, framework, lang);
  const out = [`# ${title}: ${name} (${tags.map((e) => `<${e.tag}>`).join(', ')})`, '', tr(c.description, lang), '', pkgLine('wc', lang)];
  if (ROADMAP.includes(framework)) {
    out.push(
      lang === 'id'
        ? `Paket khusus ${name} masih direncanakan; sampai rilis, pakai Web Components seperti di bawah.`
        : `A dedicated ${name} package is planned; until it ships, use the Web Components as below.`
    );
  }
  out.push(`Setup: \`get_framework_guide("${GUIDE_OF[framework]}")\`.`, '');
  out.push(lang === 'id' ? `## Aturan ${name}` : `## ${name} rules`, '', ...guide.cheat.map((l) => `- ${l}`), '');
  out.push(lang === 'id' ? '## Contoh (markup elemen)' : '## Example (element markup)', '', '```html', snip.html, '```', '');
  if (snip.js) out.push('```js', snip.js, '```', '');
  if (withCode) {
    out.push(lang === 'id' ? '## API elemen' : '## Element API', '');
    for (const file of [...new Set(tags.map((e) => e.file))]) out.push(`### ${tags.filter((e) => e.file === file).map((e) => `<${e.tag}>`).join(', ')} (packages/wc/src/${file})`, '', '```text', elementDoc(file), '```', '');
  }
  return { text: out.join('\n').trimEnd() };
}

// ---------------------------------------------------------------------------------------------------------
// list_components(framework)

/** The component list with each component's support, optionally only what one framework can use. */
export function listComponentsFor(lang = 'id', framework) {
  const bad = checkFramework(framework, lang);
  if (bad) return bad;
  const target = framework ? FRAMEWORK_TARGETS[framework] : undefined;
  const support = (id) => {
    const wc = WC_ELEMENTS.filter((e) => e.component === id).map((e) => `<${e.tag}>`);
    const vue = VUE_COMPONENTS.filter((v) => v.component === id).map((v) => v.name);
    const bz = BLAZOR_COMPONENTS.filter((b) => b.component === id).map((b) => b.name);
    return [`React`, wc.length ? `WC ${wc.join(' ')}` : null, vue.length ? `Vue ${vue.join(' ')}` : null, bz.length ? `Blazor ${bz.join(' ')}` : null].filter(Boolean).join(' | ');
  };
  const keep = (id) => !target || target === 'react' || PORTS[target].some((x) => x.component === id);
  // a group heading or page line is written only once something under it is kept
  const lines = [];
  let group;
  let page;
  for (const line of listComponents(lang).split('\n')) {
    const comp = line.match(/^ {2}- `([^`]+)` /);
    if (line.startsWith('## ')) {
      group = line;
      page = undefined;
    } else if (line.startsWith('- **') && !line.includes('(guide `')) {
      page = line;
    } else if (comp) {
      if (!keep(comp[1])) continue;
      if (group) lines.push('', group);
      if (page) lines.push(page);
      group = page = undefined;
      lines.push(`${line} [${support(comp[1])}]`);
    } else if (line.startsWith('- **')) {
      if (group) lines.push('', group);
      group = undefined;
      lines.push(line);
    } else if (line !== '') lines.push(line);
  }
  const head =
    lang === 'id'
      ? `Dukungan per komponen dalam [kurung]: React = semua; WC = Web Components (HTML, ASP.NET Razor, Angular, Svelte, Laravel, Django, juga Vue tanpa paket Vue); Vue = paket Vue (${tr(STATUS[pkg('vue').status], lang)}); Blazor.${framework ? ` Disaring untuk: ${FRAMEWORK_NAMES[framework]}.` : ''}`
      : `Support per component in [brackets]: React = all; WC = Web Components (HTML, ASP.NET Razor, Angular, Svelte, Laravel, Django, also Vue without the Vue package); Vue = the Vue package (${tr(STATUS[pkg('vue').status], lang)}); Blazor.${framework ? ` Filtered for: ${FRAMEWORK_NAMES[framework]}.` : ''}`;
  lines.splice(1, 0, '', head, '');
  return { text: lines.join('\n') };
}

// ---------------------------------------------------------------------------------------------------------
// get_framework_guide(framework)

const md = (s) => s; // the data already uses Markdown backticks

/** Decision table, package status, roadmap, conventions and security: the guide page as Markdown. */
export function frameworksOverview(lang = 'id') {
  const out = [lang === 'id' ? '# Framework & Paket' : '# Frameworks & Packages', ''];
  out.push(
    lang === 'id'
      ? 'Deteksi dulu stack aplikasinya, lalu pakai paket dan sintaks yang cocok. Komponen React hanya untuk aplikasi React / Preact; jangan dicampur ke aplikasi lain.'
      : 'Detect the app stack first, then use the matching package and syntax. The React components are for React / Preact apps only; never mix them into other apps.',
    ''
  );
  out.push(lang === 'id' ? '## Paket mana untuk framework apa' : '## Which package for which framework', '');
  out.push(lang === 'id' ? '| Stack | Paket | Guide | Catatan |' : '| Stack | Package | Guide | Notes |', '|---|---|---|---|');
  for (const s of STACKS) out.push(`| ${s.stack} | ${s.pkg ? `\`${pkg(s.pkg).name}\`` : '-'} | ${s.guide ? `\`${s.guide}\`` : '-'} | ${md(tr(s.note, lang))} |`);
  out.push('', lang === 'id' ? '## Paket dan status' : '## Packages and status', '');
  out.push(lang === 'id' ? '| Paket | Untuk | Registry | Versi | Status |' : '| Package | For | Registry | Version | Status |', '|---|---|---|---|---|');
  for (const p of PACKAGES) out.push(`| ${p.name === '-' ? '-' : `\`${p.name}\``} | ${p.label} | ${p.registry} | ${p.version} | ${tr(STATUS[p.status], lang)} |`);
  const roadmap = ROADMAP.map((id) => (pkg(id).status === 'next' ? `${pkg(id).label} (${tr(STATUS.next, lang)})` : pkg(id).label));
  out.push('', `${lang === 'id' ? 'Urutan paket berikutnya' : 'Next dedicated packages'}: ${roadmap.join(' → ')}.`, '');
  out.push(lang === 'id' ? '## Aturan elemen <eui-*>' : '## How the <eui-*> elements work', '');
  for (const c of CONVENTIONS) out.push(`- **${tr(c.title, lang)}.** ${md(tr(c.text, lang))}`);
  out.push('', lang === 'id' ? '## Keamanan' : '## Security', '');
  for (const s of SECURITY) out.push(`- ${md(tr(s, lang))}`);
  out.push('', `${lang === 'id' ? 'Detail per stack' : 'Per-stack details'}: ${GUIDE_ORDER.map((id) => `\`get_framework_guide("${id}")\``).join(', ')}.`);
  return out.join('\n');
}

/** Install, setup, example, notes and conventions of one stack. Without a framework: the overview. */
export function getFrameworkGuide(framework, lang = 'id') {
  if (framework === undefined || framework === '' || framework === 'overview') return { text: frameworksOverview(lang) };
  const g = GUIDES[framework];
  if (!g) {
    const text =
      lang === 'id'
        ? `Panduan framework tidak dikenal: "${framework}". Pilihan: ${GUIDE_ORDER.join(', ')}.`
        : `Unknown framework guide: "${framework}". Choices: ${GUIDE_ORDER.join(', ')}.`;
    return { error: true, text };
  }
  const out = [`# ${tr(g.title, lang)}`, '', pkgLine(g.pkg, lang), ''];
  out.push(lang === 'id' ? '## Pasang' : '## Install', '', '```bash', g.install, '```', '');
  if (g.pkg !== 'blazor') out.push(md(tr(NPMRC_NOTE, lang)), '');
  out.push(lang === 'id' ? '## Setup dan contoh' : '## Setup and example', '');
  for (const step of g.steps) {
    out.push(md(tr(step.text, lang)), '');
    if (step.code) out.push(`\`\`\`${step.lang ?? ''}`, step.code, '```', '');
  }
  if (g.notes.length) out.push(lang === 'id' ? '## Catatan' : '## Notes', '', ...g.notes.map((n) => `- ${md(tr(n, lang))}`), '');
  if (g.cheat) out.push(lang === 'id' ? '## Ringkas' : '## In short', '', ...g.cheat.map((l) => `- ${l}`), '');
  if (g.pkg === 'wc' || g.pkg === 'blazor' || g.pkg === 'vue') {
    out.push(lang === 'id' ? '## Aturan elemen <eui-*>' : '## How the <eui-*> elements work', '', ...CONVENTIONS.map((c) => `- **${tr(c.title, lang)}.** ${md(tr(c.text, lang))}`), '');
    out.push(lang === 'id' ? '## Keamanan' : '## Security', '', ...SECURITY.map((s) => `- ${md(tr(s, lang))}`), '');
    const ids = supported(g.pkg);
    out.push(
      lang === 'id'
        ? `Komponen yang tersedia: ${ids.map((id) => `\`${id}\``).join(', ')}. Pakai \`get_component(id, framework)\` untuk contoh dan API-nya; komponen lain belum tersedia (jangan pakai versi React).`
        : `Available components: ${ids.map((id) => `\`${id}\``).join(', ')}. Use \`get_component(id, framework)\` for their example and API; other components are not available yet (do not use the React version).`
    );
  } else {
    out.push(lang === 'id' ? 'Semua komponen tersedia: `list_components`, lalu `get_component(id)`.' : 'Every component is available: `list_components`, then `get_component(id)`.');
  }
  return { text: out.join('\n').trimEnd() };
}

/** get_guide, with the frameworks page answered as Markdown (its source is mostly data). */
export function getGuideFor(id, lang = 'id') {
  if (String(id ?? '').trim().toLowerCase() === 'frameworks') return { text: frameworksOverview(lang) };
  return getGuide(id, lang);
}
