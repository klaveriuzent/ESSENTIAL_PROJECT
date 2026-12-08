/*
 * What the MCP server tells an AI assistant, read straight from the docs: the page list and API tables in
 * src/docs/pages.js and the examples in src/docs/demos/<component>/. Nothing is copied, so the answers stay
 * in step with the docs site. Every function returns Markdown text.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bilingual, localImports, parse } from '../src/docs/demoMeta.js';
import { groups, pages } from '../src/docs/pages.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DEMOS = `${ROOT}src/docs/demos/`;
const GUIDES = `${ROOT}src/docs/guides/`;

export const LANGS = ['id', 'en'];

/** Picks the text for a language from { id, en }; plain strings stay as they are. */
const tr = (value, lang) => (value && typeof value === 'object' && !Array.isArray(value) && 'en' in value ? value[lang] : value);

/** Every component as { id, title, description, api, page, group }, in menu order. */
export const components = pages.flatMap((p) => (p.sections ?? []).map((s) => ({ ...s, page: p.id, group: p.group })));

const guidePages = pages.filter((p) => p.guide);

/** Every name exported from packages/react/src/components/index.ts (the package exports the same list). */
export const exported = new Set(
  [...readFileSync(`${ROOT}packages/react/src/components/index.ts`, 'utf8').matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) =>
    m[1].split(',').map((part) => part.trim().split(/\s+as\s+/).pop()).filter(Boolean)
  )
);

/**
 * Names to import, e.g. ['Form'] for the tables Form, Form.Item and Form.List. Tables that describe a type
 * (Rule, FormInstance) are not exports, and tables named after another component describe a prop object
 * (Table's "Column" and "Pagination"), so both are left out.
 */
const importNames = (c) =>
  [...new Set((c.api ?? []).map((tbl) => tbl.name.split(/[.\s(]/)[0]))].filter(
    (n) => exported.has(n) && (n.toLowerCase() === c.id || !components.some((o) => o.id === n.toLowerCase()))
  );

/** Finds a component by id ('button'), table name ('Form.Item') or title ('Button'), ignoring case. */
export function findComponent(query) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return undefined;
  return (
    components.find((c) => c.id === q) ??
    components.find((c) => tr(c.title, 'en').toLowerCase() === q) ??
    components.find((c) => (c.api ?? []).some((tbl) => tbl.name.toLowerCase() === q))
  );
}

/** Demo files of a component in file-name order, with the helper files they import. */
export function demosOf(id) {
  const dir = `${DEMOS}${id}/`;
  if (!existsSync(dir)) return [];
  const read = (name) => readFileSync(`${DEMOS}${name}`, 'utf8').trimEnd();
  return readdirSync(dir)
    .filter((f) => f.endsWith('.jsx') && !f.startsWith('_'))
    .sort()
    .map((file) => {
      const { meta, code } = parse(read(`${id}/${file}`));
      const helpers = [];
      const queue = localImports(code, id);
      while (queue.length) {
        const name = queue.shift();
        if (helpers.some((h) => h.name === name) || !existsSync(`${DEMOS}${name}`)) continue;
        const raw = read(name);
        helpers.push({ name, code: raw });
        queue.push(...localImports(raw, name.split('/')[0]));
      }
      return { file, title: bilingual(meta, 'title'), description: bilingual(meta, 'description'), code, helpers };
    });
}

const apiTable = (tbl, lang) => {
  const head = lang === 'id' ? '| Prop | Keterangan | Tipe | Default |' : '| Prop | Description | Type | Default |';
  const cell = (v) => String(tr(v, lang) ?? '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
  const rows = tbl.props.map((row) => `| ${row.map(cell).join(' | ')} |`);
  return [`### ${tbl.name}`, '', head, '|---|---|---|---|', ...rows].join('\n');
};

/** The menu: groups, pages, and the components on each page. */
export function listComponents(lang = 'id') {
  const out = [lang === 'id' ? '# Komponen ESSENTIAL UI' : '# ESSENTIAL UI components', ''];
  out.push(
    lang === 'id'
      ? 'Pakai `get_component` dengan id di bawah untuk API dan contoh kodenya, atau `get_guide` untuk halaman panduan.'
      : 'Use `get_component` with an id below for its API and example code, or `get_guide` for a guide page.'
  );
  for (const [key, label] of Object.entries(groups)) {
    const inGroup = pages.filter((p) => p.group === key);
    if (!inGroup.length) continue;
    out.push('', `## ${tr(label, lang)}`);
    for (const p of inGroup) {
      if (p.guide) {
        out.push(`- **${tr(p.title, lang)}** (guide \`${p.id}\`): ${tr(p.description, lang)}`);
        continue;
      }
      out.push(`- **${tr(p.title, lang)}**`);
      for (const c of p.sections) out.push(`  - \`${c.id}\` ${tr(c.title, lang)}: ${tr(c.description, lang)}`);
    }
  }
  return out.join('\n');
}

/** One component: description, how to import it, API tables and (optionally) every example with its code. */
export function getComponent(query, lang = 'id', withDemos = true) {
  const c = findComponent(query);
  if (!c) {
    const hint = lang === 'id' ? 'Komponen tidak ditemukan. Pakai `list_components` atau `search_docs`.' : 'Component not found. Use `list_components` or `search_docs`.';
    return { error: true, text: `${hint} (${query})` };
  }
  const names = importNames(c);
  const out = [`# ${tr(c.title, lang)}`, '', tr(c.description, lang), ''];
  if (names.length) {
    out.push(
      lang === 'id' ? '## Import' : '## Import',
      '',
      '```jsx',
      `// ${lang === 'id' ? 'di project ini' : 'inside this project'}`,
      `import { ${names.join(', ')} } from '@/components';`,
      `// ${lang === 'id' ? 'di aplikasi lain yang memasang paketnya' : 'in another app that installed the package'}`,
      `import { ${names.join(', ')} } from '@klaveriuzent/essential-ui';`,
      '```',
      ''
    );
  }
  if (c.api?.length) out.push('## API', '', ...c.api.map((tbl) => `${apiTable(tbl, lang)}\n`));
  const demos = demosOf(c.id);
  if (demos.length) {
    out.push(lang === 'id' ? '## Contoh' : '## Examples', '');
    for (const d of demos) {
      out.push(`### ${tr(d.title, lang) ?? d.file}`, '');
      if (d.description) out.push(tr(d.description, lang), '');
      if (!withDemos) continue;
      out.push('```jsx', d.code, '```', '');
      for (const h of d.helpers) out.push(`\`${h.name}\``, '', '```jsx', h.code, '```', '');
    }
  }
  return { text: out.join('\n').trimEnd() };
}

/** Words in a query, lower case, at least two characters. */
const words = (text) => String(text ?? '').toLowerCase().split(/[^\p{L}\p{N}_.-]+/u).filter((w) => w.length > 1);

/**
 * Components and guides that match a query, best first. A word in the title counts most, then the
 * description, then prop names and example titles, then prop descriptions. Searches both languages.
 */
export function searchDocs(query, lang = 'id', limit = 10) {
  const terms = words(query);
  if (!terms.length) return lang === 'id' ? 'Isi kata kunci pencarian.' : 'Enter a search query.';
  const both = (v) => (v && typeof v === 'object' ? `${v.id} ${v.en}` : String(v ?? '')).toLowerCase();
  const score = (fields) => terms.reduce((sum, w) => sum + fields.reduce((s, [text, weight]) => s + (text.includes(w) ? weight : 0), 0), 0);

  const hits = [
    ...components.map((c) => {
      const props = (c.api ?? []).flatMap((tbl) => [tbl.name, ...tbl.props.map((r) => r[0])]).join(' ').toLowerCase();
      const propText = (c.api ?? []).flatMap((tbl) => tbl.props.map((r) => both(r[1]))).join(' ');
      const demos = demosOf(c.id).map((d) => `${both(d.title)} ${both(d.description)}`).join(' ');
      const fields = [[`${c.id} ${both(c.title)}`, 10], [both(c.description), 4], [props, 3], [demos, 2], [propText, 1]];
      return { kind: 'component', id: c.id, title: c.title, description: c.description, score: score(fields) };
    }),
    ...guidePages.map((p) => ({ kind: 'guide', id: p.id, title: p.title, description: p.description, score: score([[`${p.id} ${both(p.title)}`, 10], [both(p.description), 4]]) })),
  ]
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (!hits.length) return lang === 'id' ? `Tidak ada hasil untuk "${query}". Coba \`list_components\`.` : `No results for "${query}". Try \`list_components\`.`;
  return hits
    .map((h) => `- ${h.kind === 'guide' ? 'guide' : 'component'} \`${h.id}\` **${tr(h.title, lang)}**: ${tr(h.description, lang)}`)
    .join('\n');
}

/**
 * A guide page as its source file. Guides are React components, so the text comes with JSX tags; headings
 * are <H2>/<H3>, inline code <C>, and code blocks <CodeBlock>.
 */
export function getGuide(id, lang = 'id') {
  const p = guidePages.find((g) => g.id === String(id ?? '').trim().toLowerCase());
  if (!p) {
    const list = guidePages.map((g) => `\`${g.id}\``).join(', ');
    return { error: true, text: `${lang === 'id' ? 'Panduan tidak ditemukan. Pilihan' : 'Guide not found. Choices'}: ${list}` };
  }
  // the changelog page only draws CHANGELOG.md: give the file itself, which is what an assistant needs
  if (p.id === 'changelog') {
    const changelog = readFileSync(`${ROOT}CHANGELOG.md`, 'utf8').trimEnd();
    return { text: [`# ${tr(p.title, lang)}`, '', tr(p.description, lang), '', changelog].join('\n') };
  }
  const file = tr(p.guide, lang);
  const source = readFileSync(`${GUIDES}${file}.jsx`, 'utf8').trimEnd();
  return { text: [`# ${tr(p.title, lang)}`, '', tr(p.description, lang), '', '```jsx', source, '```'].join('\n') };
}
