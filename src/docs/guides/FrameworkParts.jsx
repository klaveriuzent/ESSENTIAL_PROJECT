// Parts of the "Frameworks & Packages" guide built from src/docs/frameworks.js, shared by its Indonesian
// and English files (and the support matrix). Every part takes `lang`.
import { CONVENTIONS, GUIDES, PACKAGES, ROADMAP, SECURITY, STACKS, STATUS, supportOf, tr } from '../frameworks.js';
import { pages } from '../pages.js';
import { A, C, CodeBlock, H3, P, Table, UL } from './ui.jsx';

const TEXT = {
  stackHead: { id: ['Aplikasi / framework', 'Paket', 'Catatan'], en: ['App / framework', 'Package', 'Notes'] },
  none: { id: 'Tidak ada', en: 'None' },
  pkgHead: { id: ['Paket', 'Untuk', 'Registry', 'Versi', 'Status'], en: ['Package', 'For', 'Registry', 'Version', 'Status'] },
  install: { id: 'Pasang', en: 'Install' },
  matrixHead: { id: ['Komponen', 'React', 'Web Components', 'Vue', 'Blazor', 'Angular / Svelte'], en: ['Component', 'React', 'Web Components', 'Vue', 'Blazor', 'Angular / Svelte'] },
  viaWc: { id: 'lewat Web Components', en: 'via Web Components' },
  planned: { id: 'direncanakan', en: 'planned' },
  totals: {
    id: (all, wc, vue, bz) => `${all} komponen di React, ${wc} di Web Components, ${vue} di Vue, ${bz} di Blazor.`,
    en: (all, wc, vue, bz) => `${all} components in React, ${wc} in Web Components, ${vue} in Vue, ${bz} in Blazor.`,
  },
  nextRelease: { id: 'rilis berikutnya', en: 'next release' },
};

/** Text with `code` spans written in backticks, as in frameworks.js. */
export function Rich({ children }) {
  return String(children)
    .split('`')
    .map((part, i) => (i % 2 ? <C key={i}>{part}</C> : part));
}

const pkgLabel = (id) => PACKAGES.find((p) => p.id === id);

/**
 * Link to a stack's section further down. The page itself lives in the URL hash (#/frameworks), so this
 * scrolls instead of changing the hash.
 */
function JumpTo({ id, children }) {
  return (
    <button
      type="button"
      onClick={() => document.getElementById(`frameworks-${id}`)?.scrollIntoView({ behavior: 'smooth' })}
      className="cursor-pointer text-left text-blue-600 hover:underline dark:text-blue-400"
    >
      {children}
    </button>
  );
}

/** Which package for which stack. */
export function StackTable({ lang }) {
  const rows = STACKS.map((s) => [
    s.guide ? <JumpTo id={s.guide}>{s.stack}</JumpTo> : s.stack,
    s.pkg ? <C>{pkgLabel(s.pkg).name}</C> : TEXT.none[lang],
    <Rich>{tr(s.note, lang)}</Rich>,
  ]);
  return <Table head={TEXT.stackHead[lang]} rows={rows} />;
}

/** Name, registry, version and status of every package, then the roadmap order. */
export function PackageStatusTable({ lang }) {
  const rows = PACKAGES.map((p) => [
    p.name === '-' ? '-' : <C>{p.name}</C>,
    <>
      <b>{p.label}</b>: {tr(p.what, lang)}
    </>,
    p.registry,
    p.version === '-' ? '-' : <C>{p.version}</C>,
    tr(STATUS[p.status], lang),
  ]);
  return <Table head={TEXT.pkgHead[lang]} rows={rows} />;
}

/** The roadmap order; a package already in the repository says so ("Vue 3 (next release) → Angular → Svelte"). */
export const roadmapText = (lang = 'en') =>
  ROADMAP.map((id) => (pkgLabel(id).status === 'next' ? `${pkgLabel(id).label} (${TEXT.nextRelease[lang]})` : pkgLabel(id).label)).join(' → ');

/** Install, setup and example of one stack. */
export function StackGuide({ id, lang }) {
  const g = GUIDES[id];
  return (
    <section id={`frameworks-${id}`} className="scroll-mt-20">
      <H3>{tr(g.title, lang)}</H3>
      <P>
        {TEXT.install[lang]} (<C>{pkgLabel(g.pkg).name}</C>):
      </P>
      <CodeBlock>{g.install}</CodeBlock>
      {g.steps.map((step, i) => (
        <div key={i}>
          <P>
            <Rich>{tr(step.text, lang)}</Rich>
          </P>
          {step.code && <CodeBlock>{step.code}</CodeBlock>}
        </div>
      ))}
      {g.notes.length > 0 && (
        <UL>
          {g.notes.map((n, i) => (
            <li key={i}>
              <Rich>{tr(n, lang)}</Rich>
            </li>
          ))}
        </UL>
      )}
    </section>
  );
}

/** The conventions every <eui-*> element follows. */
export function Conventions({ lang }) {
  return (
    <UL>
      {CONVENTIONS.map((c, i) => (
        <li key={i}>
          <b>{tr(c.title, lang)}.</b> <Rich>{tr(c.text, lang)}</Rich>
        </li>
      ))}
    </UL>
  );
}

/** Security notes for apps. */
export function Security({ lang }) {
  return (
    <UL>
      {SECURITY.map((s, i) => (
        <li key={i}>
          <Rich>{tr(s, lang)}</Rich>
        </li>
      ))}
    </UL>
  );
}

/** Every docs component (page templates left out), in menu order. */
const allComponents = () =>
  pages.filter((p) => p.group !== 'templates').flatMap((p) => (p.sections ?? []).map((s) => ({ id: s.id, title: s.title, page: p.id })));

/** Per component: React (all), Web Components, Vue, Blazor, and what Angular / Svelte use. */
export function SupportMatrix({ lang }) {
  const list = allComponents().map((c) => ({ ...c, ...supportOf(c.id) }));
  const wc = list.filter((c) => c.wc.length).length;
  const vue = list.filter((c) => c.vue.length).length;
  const bz = list.filter((c) => c.blazor.length).length;
  const cell = (names) => (names.length ? <>✓ <span className="text-xs text-gray-500 dark:text-gray-400">{names.join(', ')}</span></> : '–');
  const rows = list.map((c) => [
    <A href={`#/${c.id}`}>{tr(c.title, lang)}</A>,
    '✓',
    cell(c.wc.map((t) => `<${t}>`)),
    cell(c.vue),
    cell(c.blazor),
    c.wc.length ? TEXT.viaWc[lang] : TEXT.planned[lang],
  ]);
  return (
    <>
      <P>{TEXT.totals[lang](list.length, wc, vue, bz)}</P>
      <Table head={TEXT.matrixHead[lang]} rows={rows} />
    </>
  );
}
