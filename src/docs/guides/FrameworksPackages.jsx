import { GUIDE_ORDER } from '../frameworks.js';
import { Conventions, PackageStatusTable, Security, StackGuide, StackTable, SupportMatrix, roadmapText } from './FrameworkParts.jsx';
import { A, C, H2, Note, P } from './ui.jsx';

export default function FrameworksPackages() {
  return (
    <>
      <P>
        ESSENTIAL UI now comes in several packages. The look, component names, prop names and part names are the same
        in all of them, so the examples and API tables on this site still apply. Only the way you write them differs per
        framework. Pick the package for your app, then follow its install steps and example below.
      </P>
      <Note title="One important rule">
        The React components are for React (and Preact) apps only. In any other app, do not mix in React components;
        use the <C>{'<eui-*>'}</C> elements of the Web Components package, the <C>Eui*</C> components of the Vue
        package, or the <C>Eui*</C> components in Blazor.
      </Note>

      <H2>Which package for which framework</H2>
      <StackTable lang="en" />

      <H2>Packages and status</H2>
      <PackageStatusTable lang="en" />
      <P>
        The Web Components and Blazor packages were first released in version 0.3.0, the Vue package
        (<C>@klaveriuzent/essential-ui-vue</C>) in version 0.4.0: Vue components with <C>v-model</C>, named slots, events,
        TypeScript types and a plugin, Nuxt included. Dedicated packages follow in this order:
        <b>{roadmapText('en')}</b>. Until a dedicated package ships, Angular and Svelte use the Web Components as shown
        below, and that keeps working afterwards.
      </P>

      <H2>Install and examples per framework</H2>
      <P>
        Every package lives on GitHub Packages. For npm, create an <C>.npmrc</C> in the app folder as in the examples;{' '}
        <C>GITHUB_TOKEN</C> is a GitHub token with the <C>read:packages</C> scope (required even though the repository is
        public).
      </P>
      {GUIDE_ORDER.map((id) => (
        <StackGuide key={id} id={id} lang="en" />
      ))}

      <H2>How the {'<eui-*>'} elements work</H2>
      <P>These apply to every framework that uses the Web Components, and the Blazor components build on them:</P>
      <Conventions lang="en" />

      <H2>Security notes</H2>
      <Security lang="en" />

      <H2>Support per component</H2>
      <P>
        This table is built from <C>src/docs/frameworks.js</C>. A test makes sure it matches the elements that really
        exist in the Web Components package, the components in the Vue and Blazor packages, and that the package versions match
        the package files. A component without a Web Component yet can be used in React for now, or replaced by the
        nearest one (e.g. <C>{'<eui-input type="number">'}</C> for InputNumber).
      </P>
      <SupportMatrix lang="en" />

      <Note title="Where next?">
        Each component page shows its own example under <b>Use in other frameworks</b>. AI assistants can read all of this
        through the MCP server: see <A href="#/ai-mcp">Using with AI</A>.
      </Note>
    </>
  );
}
