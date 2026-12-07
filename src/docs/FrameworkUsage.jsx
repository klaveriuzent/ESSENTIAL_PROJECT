// "Use in other frameworks" block on a component page: the same component as Web Components (HTML), Vue
// and Blazor, from the snippets in frameworks.js. Renders nothing for components without such a version.
import { useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { SNIPPETS, blazorOf, elementsOf, vueOf } from './frameworks.js';
import { CodeBlock } from './guides/ui.jsx';
import { useLang } from './i18n.jsx';

const UI = {
  title: { id: 'Pakai di framework lain', en: 'Use in other frameworks' },
  intro: {
    id: 'Komponen ini juga ada sebagai Web Component (HTML biasa, ASP.NET Razor Pages / MVC, Angular, Svelte, Laravel, Django), sebagai komponen Vue (paket Vue, ikut rilis berikutnya), dan sebagai komponen Blazor, dengan nama prop dan bagian yang sama.',
    en: 'This component is also available as a Web Component (plain HTML, ASP.NET Razor Pages / MVC, Angular, Svelte, Laravel, Django), as a Vue component (the Vue package, shipping in the next release) and as a Blazor component, with the same prop and part names.',
  },
  guide: { id: 'Cara memasang dan aturan tiap framework', en: 'Install steps and per-framework rules' },
  tabs: { id: 'Framework', en: 'Framework' },
};

export default function FrameworkUsage({ id }) {
  const { t } = useLang();
  const [tab, setTab] = useState('html');
  const s = SNIPPETS[id];
  if (!s) return null;
  const tabs = [
    { key: 'html', label: `HTML / Web Components (${elementsOf(id).map((x) => `<${x}>`).join(' ')})` },
    { key: 'vue', label: `Vue (${vueOf(id).join(', ')})` },
    { key: 'blazor', label: `Blazor (${blazorOf(id).join(', ')})` },
  ].filter((x) => ({ html: elementsOf, vue: vueOf, blazor: blazorOf })[x.key](id).length && (x.key !== 'vue' || s.vue));
  const active = tabs.some((x) => x.key === tab) ? tab : tabs[0].key;

  return (
    <div className="mt-8">
      <h4 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">{t(UI.title)}</h4>
      <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
        {t(UI.intro)}{' '}
        <a href="#/frameworks" className="text-blue-600 hover:underline dark:text-blue-400">
          {t(UI.guide)}
        </a>
        .
      </p>
      <div role="tablist" aria-label={t(UI.tabs)} className="mb-2 flex flex-wrap gap-1 border-b border-gray-200 dark:border-white/10">
        {tabs.map((x) => (
          <button
            key={x.key}
            type="button"
            role="tab"
            aria-selected={x.key === active}
            onClick={() => setTab(x.key)}
            className={cx(
              '-mb-px cursor-pointer border-b-2 px-3 py-1.5 font-mono text-xs',
              x.key === active ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400' : 'border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
            )}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {active === 'html' ? (
          <>
            <CodeBlock>{s.html}</CodeBlock>
            {s.js && <CodeBlock>{`// JavaScript\n${s.js}`}</CodeBlock>}
          </>
        ) : (
          <CodeBlock>{active === 'vue' ? s.vue : s.blazor}</CodeBlock>
        )}
      </div>
    </div>
  );
}
